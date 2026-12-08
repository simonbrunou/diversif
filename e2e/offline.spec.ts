import { test, expect, type Page } from '@playwright/test';
import { awaitHydration, birthDateMonthsAgo, createChild, signUpAndCreateChild } from './_helpers';

// The `queuedBy` of each row waiting in the offline queue's IndexedDB store,
// undefined for a row that records none.
function queuedOwners(page: Page): Promise<unknown[]> {
  return page.evaluate(async () => {
    const dbReq = indexedDB.open('diversif-offline');
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      dbReq.onsuccess = () => resolve(dbReq.result);
      dbReq.onerror = () => reject(dbReq.error);
    });
    return new Promise<unknown[]>((resolve, reject) => {
      const tx = db.transaction('log', 'readonly');
      const req = tx.objectStore('log').getAll();
      req.onsuccess = () => resolve(req.result.map((row: { queuedBy?: unknown }) => row.queuedBy));
      req.onerror = () => reject(req.error);
    });
  });
}

// How many rows wait in that store.
async function queuedRows(page: Page): Promise<number> {
  return (await queuedOwners(page)).length;
}

// Smoke: when navigator.onLine is false, the log form's durable submit
// (src/lib/offline/submit.ts) must short-circuit, write to IDB, and surface
// the queued toast. The replay-on-online path is covered by the unit tests
// in src/lib/offline/, which replay against the real log action. End to end
// we check that the layout turns a replay into the repas's milestone toast
// ("a queued first repas is celebrated when it replays on reconnect"), and
// that only one of two open tabs replays it ("two open tabs replay a queued
// repas once and celebrate it once").
test('queues a log submission while offline', async ({ page }) => {
  const childId = await signUpAndCreateChild(page, 'Lulu', birthDateMonthsAgo(7), 'offline');

  await page.goto(`/child/${childId}/log`);

  const firstFoodBtn = page.locator('ul button[type="button"]').first();
  await firstFoodBtn.waitFor({ state: 'visible', timeout: 8000 });
  await firstFoodBtn.click();
  await expect(page.locator('input[name="foodId"]')).toBeAttached({ timeout: 3000 });

  // Patch navigator.onLine to false. context.setOffline drops connections at
  // the network layer, but our offline path is gated on the JS property:
  // patching it directly keeps the page alive so the submit skips the
  // network and routes through the queue.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true });
  });

  // Anchored: the submit is now exactly "Enregistrer", while the rail CTA and
  // the mobile FAB both carry "Enregistrer un repas".
  await page.getByRole('button', { name: /^enregistrer$/i }).click();

  await expect(
    page.getByText('Enregistré hors-ligne, sera synchronisé.', { exact: true })
  ).toBeVisible({ timeout: 8000 });

  // After the queued toast, the page navigates back to the child dashboard.
  await expect(page).toHaveURL(/\/child\/\d+$/, { timeout: 8000 });

  // Verify the row was written to IDB. This is the durability contract that
  // matters for the offline UX : the entry survives until flush picks it up.
  expect(await queuedRows(page)).toBeGreaterThanOrEqual(1);
});

// Regression for the F-P4 audit finding: a request that fails at the
// transport layer while navigator.onLine is still true (weak signal,
// DNS blip, connected-but-no-internet wifi, timeout…) must NOT wipe the
// form via SvelteKit's error boundary. It should degrade to the same
// durable offline queue as the true-offline path above.
test('a transport failure while online queues the entry instead of wiping the form', async ({
  page
}) => {
  const childId = await signUpAndCreateChild(page, 'Mimi', birthDateMonthsAgo(7), 'flaky');

  await page.goto(`/child/${childId}/log`);

  const firstFoodBtn = page.locator('ul button[type="button"]').first();
  await firstFoodBtn.waitFor({ state: 'visible', timeout: 8000 });
  await firstFoodBtn.click();
  await expect(page.locator('input[name="foodId"]')).toBeAttached({ timeout: 3000 });

  // navigator.onLine stays true throughout — this is the "flaky but
  // reportedly online" case the true-offline precheck above can't catch.
  // Abort the log POST at the network layer so the browser's fetch()
  // rejects: the durable submit reads that as an unreachable server.
  await page.route(`**/child/${childId}/log`, (route) => {
    if (route.request().method() === 'POST') {
      return route.abort('failed');
    }
    return route.continue();
  });

  await page.getByRole('button', { name: /^enregistrer$/i }).click();

  // Must degrade to the offline-queue toast, never the error boundary.
  await expect(
    page.getByText('Enregistré hors-ligne, sera synchronisé.', { exact: true })
  ).toBeVisible({ timeout: 8000 });
  await expect(page.getByText(/erreur/i)).toHaveCount(0);

  // Still navigates back to the dashboard rather than an error page.
  await expect(page).toHaveURL(/\/child\/\d+$/, { timeout: 8000 });

  expect(await queuedRows(page)).toBeGreaterThanOrEqual(1);
});

// The log page passes the signed-in user's id to its form as `queuedBy`, and
// each queued row records it (#566). One parent queues a repas for each of two
// children. Both rows then hold the same number, which a page that passed the
// child's id, or no id, would not give. This case does not show whose id the
// number is. The two replay tests below do: the log action refuses a row that
// carries another id than the signed-in user's, and their milestone toast
// then never shows.
test('the repas one parent queues for two children record the same id', async ({ page }) => {
  const childIds = [
    await signUpAndCreateChild(page, 'Zoé', birthDateMonthsAgo(7), 'owner'),
    await createChild(page, 'Tom', birthDateMonthsAgo(7))
  ];

  // Every log POST fails, so each submit queues its repas, and the replay
  // that the second page load starts leaves the first row in the queue.
  await page.route('**/child/*/log', (route) =>
    route.request().method() === 'POST' ? route.abort('failed') : route.continue()
  );

  for (const childId of childIds) {
    await page.goto(`/child/${childId}/log`);
    const firstFoodBtn = page.locator('ul button[type="button"]').first();
    await firstFoodBtn.waitFor({ state: 'visible', timeout: 8000 });
    await firstFoodBtn.click();
    await expect(page.locator('input[name="foodId"]')).toBeAttached({ timeout: 3000 });
    await page.getByRole('button', { name: /^enregistrer$/i }).click();
    await expect(page).toHaveURL(/\/child\/\d+$/, { timeout: 8000 });
  }

  const owners = await queuedOwners(page);
  expect(owners).toHaveLength(2);
  expect(typeof owners[0]).toBe('number');
  expect(owners[1]).toBe(owners[0]);
});

// The replay redirect carries the milestone flags the dashboard reads after
// an online log. A first repas logged offline must still be celebrated when
// the queue replays it, even with a second queued repas replaying right
// behind it, not reduced to "Synchronisé." toasts.
test('a queued first repas is celebrated when it replays on reconnect', async ({ page }) => {
  const childId = await signUpAndCreateChild(page, 'Nino', birthDateMonthsAgo(7), 'replay');

  await page.goto(`/child/${childId}/log`);
  // Patched once: the second repas is reached by client-side navigation,
  // which keeps the patch, while a full page load would reset it.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true });
  });

  // Poire is not an allergen, so the first repas reaches the first-repas
  // milestone and the second one reaches none.
  const queuePoire = async () => {
    await page.getByPlaceholder('Rechercher un aliment…', { exact: true }).fill('Poire');
    await page
      .getByRole('button', { name: /^Poire/ })
      .first()
      .click();
    await page.getByRole('button', { name: /^enregistrer$/i }).click();
    await expect(page).toHaveURL(/\/child\/\d+$/, { timeout: 8000 });
  };
  await queuePoire();
  // The dashboard opens its welcome dialog over the log CTA.
  await page.getByRole('dialog').getByRole('button', { name: 'Fermer', exact: true }).click();
  await page.getByRole('link', { name: /enregistrer un premier repas/i }).click();
  await queuePoire();
  expect(await queuedRows(page)).toBe(2);

  // Back online: the layout's 'online' listener flushes the queue.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
    window.dispatchEvent(new Event('online'));
  });

  // Both repas have replayed before the toasts are checked, so a toast the
  // second one would add can't arrive after the assertions. The absence check
  // counts once instead of retrying: toHaveCount(0) would wait out the 4 s
  // toast and pass after a "Synchronisé." toast has come and gone.
  await expect.poll(() => queuedRows(page), { timeout: 8000 }).toBe(0);
  await expect(page.getByText('Premier repas noté.', { exact: true })).toBeVisible();
  expect(await page.getByText('Synchronisé.', { exact: true }).count()).toBe(0);
});

// Every open tab flushes the queue on reconnect, and only one of them may
// replay a queued repas: the other tab replaying it too toasted the same
// milestone twice (#452).
test('two open tabs replay a queued repas once and celebrate it once', async ({
  page,
  context
}) => {
  const childId = await signUpAndCreateChild(page, 'Lino', birthDateMonthsAgo(7), 'twotabs');

  // The second tab opens before the repas is queued: its mount flush would
  // otherwise replay the row on load, before any reconnect.
  const other = await context.newPage();
  await other.goto(`/child/${childId}`);
  await awaitHydration(other);
  await page.goto(`/child/${childId}/log`);
  for (const p of [page, other]) {
    await p.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true });
    });
  }

  await page.getByPlaceholder('Rechercher un aliment…', { exact: true }).fill('Poire');
  await page
    .getByRole('button', { name: /^Poire/ })
    .first()
    .click();
  await page.getByRole('button', { name: /^enregistrer$/i }).click();
  await expect(page).toHaveURL(/\/child\/\d+$/, { timeout: 8000 });
  expect(await queuedRows(page)).toBe(1);

  // Makes the old code's double replay happen every time. The first replay's
  // answer reaches its tab only once a second replay was sent, or after
  // 500 ms, so the other tab has read the row before the first deletes it.
  // A second replay reaches the server only once the server has answered the
  // first, so it gets the stored redirect, the path that celebrated the repas
  // again, instead of a 409 that only retries it on the next minute's flush.
  const replayers = new Set<Page>();
  let replays = 0;
  const firstAnswered = Promise.withResolvers<void>();
  const secondSent = Promise.withResolvers<void>();
  await context.route(`**/child/${childId}/log`, async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    replayers.add(route.request().frame().page());
    replays += 1;
    if (replays > 1) {
      secondSent.resolve();
      await firstAnswered.promise;
      return route.continue();
    }
    const response = await route.fetch().finally(() => firstAnswered.resolve());
    await Promise.race([secondSent.promise, new Promise((resolve) => setTimeout(resolve, 500))]);
    await route.fulfill({ response });
  });

  await Promise.all(
    [page, other].map((p) =>
      p.evaluate(() => {
        Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
        window.dispatchEvent(new Event('online'));
      })
    )
  );

  // A tab toasts once its own pass ends, after the queue drained. Wait for
  // the toast in every tab that replayed, then count once: a retrying
  // toHaveCount would let a duplicate expire after 4 s and pass.
  await expect.poll(() => queuedRows(page), { timeout: 8000 }).toBe(0);
  for (const p of replayers) {
    await expect(p.getByText('Premier repas noté.', { exact: true })).toBeVisible();
  }
  const toasts = async (text: string) =>
    (await page.getByText(text, { exact: true }).count()) +
    (await other.getByText(text, { exact: true }).count());
  expect(await toasts('Premier repas noté.')).toBe(1);
  expect(await toasts('Synchronisé.')).toBe(0);
  expect(replayers.size).toBe(1);
});

// The offline fallback page (/offline) is a prerendered SvelteKit route. The
// service worker (src/service-worker/index.ts) serves it only when a
// navigation's own strategy fails (PrecacheFallbackPlugin), never as a global
// navigateFallback: that would answer ALL navigations, online and offline,
// and break this SSR app.
