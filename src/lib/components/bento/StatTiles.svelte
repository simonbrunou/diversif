<script lang="ts">
  import { CalendarDays, ChevronRight, ShieldCheck, Sprout } from '@lucide/svelte';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import * as m from '#lib/paraglide/messages.js';

  let {
    childId,
    loggedCount,
    total,
    allergenHref,
    foodsIntroduced,
    weekCount,
    streakCurrent,
    streakRecord
  }: {
    childId: string;
    loggedCount: number;
    total: number;
    allergenHref: string;
    foodsIntroduced: number;
    weekCount: number;
    streakCurrent: number;
    /** All-time longest streak. Only surfaced when it beats the current one. */
    streakRecord: number;
  } = $props();

  const streakUnit = $derived(
    streakCurrent === 1 ? m.aujourdhuiBilanStreakUnitOne() : m.aujourdhuiBilanStreakUnitOther()
  );

  const weekLabel = $derived(
    weekCount === 1
      ? m.aujourdhuiBilanAlimentsDeltaOne()
      : m.aujourdhuiBilanAlimentsDeltaOther({ count: String(weekCount) })
  );

  const showRecord = $derived(streakRecord > streakCurrent);
  const recordLabel = $derived(
    streakRecord === 1
      ? m.aujourdhuiBilanStreakRecordOne()
      : m.aujourdhuiBilanStreakRecordOther({ days: String(streakRecord) })
  );
</script>

<section class="mb-4 rounded-hero p-4 tabular-nums lg:px-7 lg:pt-6">
  <h2 class="mb-3 font-display text-2xl font-bold tracking-tight">{m.aujourdhuiSummary()}</h2>
  <a href={localizedHref(`/child/${childId}/foods`)}>
    <span class="icon"><Sprout size={20} aria-hidden="true" /></span>
    <span>
      {m.aujourdhuiBilanAliments()}{#if weekCount > 0}<small class="block text-xs">
          {weekLabel}
        </small>{/if}
    </span>
    <strong>{foodsIntroduced}</strong><ChevronRight size={16} aria-hidden="true" />
  </a>
  <a href={localizedHref(`/child/${childId}/foods?segment=stats`)}>
    <span class="icon"><CalendarDays size={20} aria-hidden="true" /></span>
    <span>
      {m.aujourdhuiBilanStreak()}{#if showRecord}<small class="block text-xs">
          {recordLabel}
        </small>{/if}
    </span>
    <strong>
      {streakCurrent} <span class="text-xs font-medium">{streakUnit}</span>
    </strong><ChevronRight size={16} aria-hidden="true" />
  </a>
  <a href={allergenHref}>
    <span class="icon"><ShieldCheck size={20} aria-hidden="true" /></span>
    <span>{m.aujourdhuiAllergensLogged()}</span>
    <strong>{loggedCount} / {total}</strong><ChevronRight size={16} aria-hidden="true" />
  </a>
</section>

<style>
  section {
    background: var(--garden-panel);
  }
  a {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 0.625rem;
    min-height: 3.875rem;
    padding-block: 0.5rem;
    font-weight: 500;
  }
  a + a {
    border-top: 1px solid var(--garden-line);
  }
  a:hover strong {
    text-decoration: underline;
  }
  .icon {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 50%;
    background: var(--garden-paper);
  }
  strong {
    font-weight: 800;
  }
  small {
    color: var(--garden-muted);
  }
  @media (max-width: 22rem) {
    a {
      display: flex;
      flex-wrap: wrap;
    }
    .icon {
      display: none;
    }
    strong {
      margin-left: auto;
    }
    a > span {
      min-width: 0;
    }
  }
</style>
