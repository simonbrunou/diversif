import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import adapter from '@sveltejs/adapter-node';
import type { Adapter, Builder } from '@sveltejs/kit';

/**
 * The `Cache-Control` of `/service-worker.js` (#826). adapter-node's static
 * middleware answers that path before SvelteKit's `handle` runs, and it sets
 * the header only under `/_app/immutable/`. Without one, Cloudflare cached the
 * worker at the edge: after a deploy it served the previous build's worker,
 * whose precache asked for chunks the new container answers 404, so a fresh
 * browser failed to install it. With `no-cache`, a cache must revalidate the
 * worker with the origin, by its etag, before it reuses a stored copy.
 */
const WORKER_CACHE_CONTROL = 'no-cache';

const ASSETS_LINE = 'export const assets = JSON.parse(';

/**
 * adapter-node, with the client source maps left out of its asset table and
 * `Cache-Control: no-cache` on the service worker.
 *
 * With SENTRY_AUTH_TOKEN set, the build writes hidden source maps.
 * After the adapter runs, the `@sentry/sveltekit` post `buildApp` hook
 * tries to upload them and deletes them even if the upload fails.
 * adapter-node records each file that `writeClient()` returns, with its size
 * and etag, in the asset table it writes into build/adapter-node.js, and its
 * static middleware answers every path in that table without looking at the
 * disk again. So each deleted map's URL answered 200 with an empty body
 * (#722).
 *
 * The builder handed to adapter-node here still copies the maps into
 * build/client, where the upload finds each one next to its chunk, but its
 * `writeClient()` leaves them out of the list it returns. The table then holds
 * no `.map` path once the files are gone, and a map URL falls through
 * to SvelteKit's 404, as in a build that wrote no maps. A `.map` file under
 * static/ is not served either.
 *
 * Once adapter-node has written the table, the worker's entry gains a
 * `cache_control` field. The static middleware copies each entry's fields
 * into the asset it serves and sends `cache_control` on the 200 and the 304
 * alike.
 */
export function nodeAdapter(options: Parameters<typeof adapter>[0]): Adapter {
  const inner = adapter(options);
  return {
    ...inner,
    async adapt(builder) {
      // Every other member, getters such as mimeTypes and the methods that
      // call this.getServerDirectory(), still resolves on the real builder.
      const withoutMaps: Builder = Object.create(builder);
      withoutMaps.writeClient = (dest) => {
        // Sentry probes the adapter with no builder.root in a temporary
        // working directory. It saves this path minus /client for the real
        // build. Drop the workaround once Sentry handles the absolute path
        // from adapter-node 6.0.8 without keeping the temporary directory (#835).
        const target = builder.root
          ? dest
          : path.relative(process.cwd(), dest).replaceAll(path.sep, '/');
        return builder.writeClient(target).filter((file) => !file.endsWith('.map'));
      };
      await inner.adapt(withoutMaps);
      setWorkerCacheControl(
        path.join(options?.out ?? 'build', 'adapter-node.js'),
        `${builder.config.paths.base}/service-worker.js`
      );
    }
  };
}

/**
 * Rewrites the `assets` line of build/adapter-node.js with `cache_control` on
 * the worker's entry. Throws when the line or the entry is missing, so a
 * change in adapter-node's output fails the build instead of shipping the
 * worker without the header.
 */
function setWorkerCacheControl(file: string, key: string) {
  const lines = readFileSync(file, 'utf8').split('\n');
  const index = lines.findIndex((line) => line.startsWith(ASSETS_LINE) && line.endsWith(');'));
  if (index === -1) throw new Error(`nodeAdapter: no \`${ASSETS_LINE}\` line in ${file}`);
  const table = JSON.parse(JSON.parse(lines[index].slice(ASSETS_LINE.length, -2))) as {
    entries: [string, Record<string, unknown>][];
  };
  const entry = table.entries.find(([url]) => url === key);
  if (!entry) throw new Error(`nodeAdapter: no ${key} in the asset table of ${file}`);
  entry[1].cache_control = WORKER_CACHE_CONTROL;
  lines[index] = `${ASSETS_LINE}${JSON.stringify(JSON.stringify(table))});`;
  writeFileSync(file, lines.join('\n'));
}
