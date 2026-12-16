<script lang="ts" module>
  import { Calendar, BookText, Sparkles, User } from '@lucide/svelte';
  import { localizedHref } from '#lib/utils/localized-href.js';

  type Tab = {
    href: (childId: string) => string;
    labelKey:
      'chromeTabsAujourdhui' | 'chromeTabsCarnet' | 'chromeTabsDecouvrir' | 'chromeTabsProfil';
    matcher: (path: string) => boolean;
    icon: typeof Calendar;
  };

  const TABS: Tab[] = [
    {
      href: (id) => localizedHref(`/child/${id}`),
      labelKey: 'chromeTabsAujourdhui',
      matcher: (p) => /^\/child\/[^/]+$/.test(p),
      icon: Calendar
    },
    {
      href: (id) => localizedHref(`/child/${id}/foods`),
      labelKey: 'chromeTabsCarnet',
      matcher: (p) => /^\/child\/[^/]+\/(foods|allergens|analytics)/.test(p),
      icon: BookText
    },
    {
      href: (id) => localizedHref(`/child/${id}/guide`),
      labelKey: 'chromeTabsDecouvrir',
      matcher: (p) => /^\/child\/[^/]+\/(guide|suggestions|menu)/.test(p) || p === '/sources',
      icon: Sparkles
    },
    {
      href: () => localizedHref('/account'),
      labelKey: 'chromeTabsProfil',
      matcher: (p) =>
        p.startsWith('/account') ||
        p.startsWith('/passkeys') ||
        p === '/cgu' ||
        p === '/mentions-legales' ||
        p === '/politique-confidentialite' ||
        p === '/cookies',
      icon: User
    }
  ];
</script>

<script lang="ts">
  import { goto } from '$app/navigation';
  import { Plus } from '@lucide/svelte';
  import * as m from '#lib/paraglide/messages.js';

  let {
    childId,
    currentPath,
    showLog
  }: {
    childId: string;
    currentPath: string;
    showLog: boolean;
  } = $props();
</script>

<nav aria-label={m.chromeBottomNavLabel()} style="view-transition-name: bottom-nav">
  {#each TABS as tab, i (tab.labelKey)}
    {#if i === 2 && showLog}
      <button
        type="button"
        class={['log shrink-0', { dashboard: TABS[0].matcher(currentPath) }]}
        onclick={() => goto(localizedHref(`/child/${childId}/log`))}
        aria-label={m.chromeFabLog()}
      >
        <span class="disc grid place-items-center rounded-full bg-primary text-primary-foreground">
          <Plus size={24} aria-hidden="true" />
        </span>
        <span class="text-2xs font-medium md:hidden lg:inline lg:text-sm">
          {m.chromeFabLogShort()}
        </span>
      </button>
    {/if}
    <a
      href={tab.href(childId)}
      aria-current={tab.matcher(currentPath) ? 'page' : undefined}
      class="flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 text-2xs font-semibold md:flex-row md:gap-2 md:text-sm"
    >
      <tab.icon class="md:hidden lg:block" size={19} aria-hidden="true" />
      {m[tab.labelKey]()}
    </a>
  {/each}
</nav>

<style>
  nav {
    position: fixed;
    z-index: 30;
    inset: auto 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-top: 1px solid var(--garden-line);
    background: hsl(var(--canvas));
    padding: 0.5rem 0.25rem calc(0.5rem + env(safe-area-inset-bottom));
  }
  a {
    flex: 1;
    max-width: 7rem;
    color: hsl(var(--ink-soft));
  }
  a[aria-current],
  a:hover {
    color: hsl(var(--ink));
    font-weight: 800;
  }
  .log {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    margin-inline: 0.5rem;
    border-radius: var(--radius-tile);
  }
  .disc {
    width: 3rem;
    height: 3rem;
  }
  .log:hover {
    filter: brightness(1.12);
  }
  @media (max-width: 21rem) {
    nav:has(.log) {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
    }
    .log {
      grid-column: 2;
      grid-row: 1 / 3;
    }
    .disc {
      width: 2.75rem;
      height: 2.75rem;
    }
    a {
      max-width: none;
    }
  }
  @media (min-width: 48rem) {
    nav {
      position: static;
      flex-wrap: wrap;
      border: 0;
      padding: 0;
      gap: 0.25rem;
    }
    a {
      flex: auto;
      max-width: none;
      border-radius: 9999px;
      padding-inline: 0.375rem;
    }
    a[aria-current],
    a:hover {
      background: hsl(var(--surface-2));
      font-weight: 600;
    }
    .log {
      order: 1;
      flex-direction: row;
      margin: 0;
      min-height: 2.75rem;
      padding-inline: 0.75rem;
      border-radius: 9999px;
      gap: 0.25rem;
      background: hsl(var(--primary));
      color: hsl(var(--primary-foreground));
    }
    .disc {
      width: 1.25rem;
      height: auto;
    }
    .disc :global(svg) {
      width: 100%;
    }
    .log.dashboard {
      display: none;
    }
  }
  @media (min-width: 64rem) {
    nav {
      gap: 0.5rem;
    }
    a {
      padding-inline: 0.875rem;
    }
  }
</style>
