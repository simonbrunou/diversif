<script lang="ts">
  import type { Snippet } from 'svelte';
  import { goto } from '$app/navigation';
  import { CalendarDays, ChevronDown, Plus } from '@lucide/svelte';
  import { TABS } from '../BottomNavBento.svelte';
  import ChildSwitcherDrawer from '../ChildSwitcherDrawer.svelte';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import { PARIS_TIME_ZONE } from '#lib/utils/paris-date.js';
  import type { ChildSummary } from '#lib/types.js';
  import * as m from '#lib/paraglide/messages.js';
  import { getLocale } from '#lib/paraglide/runtime.js';
  import apple from './apple.svg?no-inline';
  import garden from './garden.svg';

  let {
    child,
    kids,
    ageMonths,
    now,
    observations,
    children
  }: {
    child: { id: number; name: string };
    kids: ChildSummary[];
    ageMonths: number;
    now: number;
    observations: Snippet;
    children: Snippet;
  } = $props();

  let switching = $state(false);
  const childId = $derived(String(child.id));
  const age = $derived(
    ageMonths === 1 ? m.childAgeMonthsOne() : m.childAgeMonthsOther({ months: ageMonths })
  );
  const title = $derived(
    /^[aeiouœæàâäéèêëîïôöùûü]/i.test(child.name)
      ? m.aujourdhuiDayElided({ name: child.name })
      : m.aujourdhuiDay({ name: child.name })
  );
  const date = $derived(
    new Intl.DateTimeFormat(getLocale(), {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone: PARIS_TIME_ZONE
    }).format(now)
  );

  function logMeal() {
    void goto(localizedHref(`/child/${childId}/log`));
  }
</script>

<div class="jardin flex-1 text-sm">
  <header>
    <div class="wrap flex items-center justify-between gap-2">
      <a
        href={localizedHref('/')}
        class="brand flex shrink-0 whitespace-nowrap min-h-11 min-w-0 items-center gap-1 font-display text-2xl font-extrabold tracking-tighter lowercase md:text-3xl"
      >
        <img src={apple} width="36" height="36" alt="" class="-rotate-12" />
        {m.chromePublicHeaderBrand()}
      </a>
      <nav aria-label={m.chromeBottomNavLabel()}>
        {#each TABS as tab, i (tab.labelKey)}
          {#if i === 2}
            <button
              type="button"
              class="log mobile shrink-0"
              onclick={logMeal}
              aria-label={m.chromeFabLog()}
            >
              <span class="disc grid place-items-center rounded-full">
                <Plus size={24} aria-hidden="true" />
              </span>
              <span class="caption text-2xs font-medium">{m.chromeFabLogShort()}</span>
            </button>
          {/if}
          <a
            href={tab.href(childId)}
            aria-current={i === 0 ? 'page' : undefined}
            class="flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 text-2xs font-semibold md:flex-row md:gap-2 md:text-sm"
          >
            <tab.icon class="md:hidden lg:block" size={19} aria-hidden="true" />
            {m[tab.labelKey]()}
          </a>
        {/each}
      </nav>
      <button
        type="button"
        class="child flex min-h-11 min-w-0 tabular-nums items-center gap-2 text-left text-xs font-semibold md:text-sm"
        onclick={() => (switching = true)}
        aria-haspopup="dialog"
      >
        <span
          class="initial flex size-8 shrink-0 items-center justify-center rounded-full font-display text-xl"
          aria-hidden="true"
        >
          {Array.from(child.name)[0]}
        </span>
        <span class="min-w-0">
          {child.name}, {age}<span class="sr-only">, {m.chromeHeaderChangeChild()}</span>
        </span>
        <ChevronDown size={16} class="shrink-0" aria-hidden="true" />
      </button>
    </div>
  </header>

  <main id="main" class="wrap">
    {@render observations()}
    <div class="banner relative isolate overflow-hidden rounded-hero">
      <img class="scene" src={garden} alt="" width="1120" height="280" />
      <div class="welcome relative min-w-0">
        <p class="flex items-center gap-2 text-xs font-semibold md:text-sm">
          <CalendarDays size={16} class="shrink-0" aria-hidden="true" />
          <span class="min-w-0 first-letter:uppercase">{date}</span>
        </p>
        <h1
          class="mt-3 font-display text-3xl font-bold leading-none tracking-tight text-balance md:text-4xl lg:text-5xl"
        >
          {title}
        </h1>
        <button
          type="button"
          onclick={logMeal}
          class="log desktop mt-7 items-center gap-2 rounded-full px-6 py-3.5 font-semibold"
        >
          <Plus size={20} aria-hidden="true" />{m.chromeFabLog()}
        </button>
      </div>
    </div>
    {@render children()}
  </main>

  <ChildSwitcherDrawer
    bind:open={switching}
    kids={kids.map((k) => ({ id: String(k.id), name: k.name, birthMonth: k.birthDate }))}
    currentChildId={childId}
  />
</div>

<style>
  .jardin {
    --garden-paper: #fffdf7;
    --garden-panel: #edf4e5;
    --garden-sky: #d5effb;
    --garden-ink: #153f34;
    --garden-muted: #526861;
    --garden-button: #174f3d;
    --garden-line: color-mix(in srgb, var(--garden-ink) 14%, transparent);
    background: var(--garden-paper);
    color: var(--garden-ink);
    overflow-wrap: anywhere;
  }
  :global(.dark) .jardin {
    --garden-paper: #142824;
    --garden-panel: #233f36;
    --garden-sky: #244959;
    --garden-ink: #eef7e7;
    --garden-muted: #c0cfc8;
    --garden-button: #c2eeae;
  }
  header {
    border-bottom: 1px solid var(--garden-line);
  }
  .wrap {
    width: min(92%, 67.5rem);
    margin-inline: auto;
  }
  header .wrap {
    min-height: 4rem;
  }
  .child {
    max-width: 52%;
  }
  .initial {
    background: var(--garden-panel);
  }
  nav {
    position: fixed;
    z-index: 30;
    inset: auto 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-top: 1px solid var(--garden-line);
    background: var(--garden-paper);
    padding: 0.5rem 0.25rem calc(0.5rem + env(safe-area-inset-bottom));
  }
  nav a {
    flex: 1;
    max-width: 7rem;
    color: var(--garden-muted);
  }
  nav a[aria-current],
  nav a:hover {
    color: var(--garden-ink);
    font-weight: 800;
  }
  .desktop,
  .disc {
    background: var(--garden-button);
    color: var(--garden-paper);
  }
  .log:hover {
    filter: brightness(1.12);
  }
  .mobile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 3.25rem;
    margin-inline: 0.5rem;
    border-radius: var(--radius-tile);
  }
  .disc {
    width: 3rem;
    height: 3rem;
  }
  .mobile:focus-visible {
    outline-width: 4px;
  }
  @media (max-width: 47.99rem) {
    :global(html:has(.jardin)) {
      scroll-padding-bottom: calc(7rem + env(safe-area-inset-bottom));
    }
  }
  .desktop {
    display: none;
  }
  main {
    padding-block: 1rem calc(6rem + env(safe-area-inset-bottom));
  }
  .banner {
    background: var(--garden-sky);
    margin-bottom: 1.25rem;
  }
  .scene {
    position: absolute;
    bottom: 0;
    right: 0;
    width: min(154%, 44rem);
    max-width: none;
    pointer-events: none;
  }
  :global(.dark) .scene {
    filter: brightness(0.8);
  }
  .welcome {
    padding: 1.375rem 5% min(29%, 8.5rem);
  }
  h1 {
    max-width: min(5.8em, 61%);
  }
  @media (max-width: 22rem) {
    header .wrap {
      flex-wrap: wrap;
      padding-block: 0.5rem;
    }
    .child {
      max-width: 100%;
    }
    .initial {
      display: none;
    }
    .mobile {
      min-width: 2.75rem;
    }
    .disc {
      width: 2.75rem;
      height: 2.75rem;
    }
    nav a {
      min-width: 0;
    }
    h1 {
      max-width: 100%;
    }
    .welcome {
      padding-bottom: 39%;
    }
    main {
      padding-bottom: calc(8rem + env(safe-area-inset-bottom));
    }
  }
  @media (max-width: 21rem) {
    nav {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
    }
    .mobile {
      grid-column: 2;
      grid-row: 1 / 3;
    }
    nav a {
      max-width: none;
    }
  }
  @media (min-width: 48rem) {
    header .wrap {
      min-height: 5.25rem;
    }
    .child {
      max-width: 23%;
    }
    nav {
      position: static;
      border: 0;
      padding: 0;
      gap: 0.25rem;
    }
    nav a {
      white-space: nowrap;
      flex: auto;
      max-width: none;
      border-radius: 9999px;
      padding-inline: 0.5rem;
    }
    nav a[aria-current],
    nav a:hover {
      background: var(--garden-panel);
      font-weight: 600;
    }
    .desktop {
      display: flex;
    }
    .mobile {
      display: none;
    }
    main {
      padding-block: 2rem 4rem;
    }
    .banner {
      display: flex;
      align-items: center;
      min-height: 17.5rem;
      margin-bottom: 2rem;
    }
    .scene {
      width: 105%;
    }
    .welcome {
      width: 54%;
      padding: 2.375rem 0 3.5rem 5%;
    }
    h1 {
      max-width: 100%;
    }
  }
  @media (min-width: 64rem) {
    nav {
      gap: 0.75rem;
    }
    nav a {
      padding-inline: 1rem;
    }
  }
</style>
