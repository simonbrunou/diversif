<script lang="ts">
  import { goto } from '$app/navigation';
  import { CalendarDays, Plus } from '@lucide/svelte';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import { PARIS_TIME_ZONE } from '#lib/utils/paris-date.js';
  import * as m from '#lib/paraglide/messages.js';
  import { getLocale } from '#lib/paraglide/runtime.js';
  import garden from './garden.svg';

  let { child, now }: { child: { id: number; name: string }; now: number } = $props();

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
</script>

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
      onclick={() => goto(localizedHref(`/child/${child.id}/log`))}
      class="desktop bg-primary text-primary-foreground hover:bg-primary/90 mt-7 items-center gap-2 rounded-full px-6 py-3.5 font-semibold"
    >
      <Plus size={20} aria-hidden="true" />{m.chromeFabLog()}
    </button>
  </div>
</div>

<style>
  .desktop {
    display: none;
  }
  .banner {
    background: hsl(var(--garden-sky));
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
    h1 {
      max-width: 100%;
    }
    .welcome {
      padding-bottom: 39%;
    }
  }
  @media (min-width: 48rem) {
    .desktop {
      display: flex;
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
</style>
