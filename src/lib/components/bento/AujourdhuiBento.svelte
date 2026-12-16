<!-- src/lib/components/bento/AujourdhuiBento.svelte -->
<script lang="ts">
  import StatTiles from './StatTiles.svelte';
  import AllergensSnapshot, { type AllergenPillState } from './AllergensSnapshot.svelte';
  import ReminderStrip from './ReminderStrip.svelte';
  import RecentFeed from './RecentFeed.svelte';
  import type { Reminder } from '#lib/server/guidance/reminders.js';
  import type { RecentEntry } from '#lib/types.js';
  import { isPriorityAllergen } from '#lib/utils/allergens.js';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import * as m from '#lib/paraglide/messages.js';
  import { FileText, ChevronRight, UtensilsCrossed } from '@lucide/svelte';

  type Stats = {
    foodsIntroduced: number;
    weekCount: number;
  };

  // Mirrors AllergenItem from #lib/server/guidance/allergen-history — declared
  // locally (like CarnetBento) so this client component doesn't import a
  // server module.
  type AllergenStatusItem = {
    id: string;
    label: string;
    state: 'cleared' | 'todo' | 'inconfort' | 'reaction' | 'fading';
    worstEntryId: number | null;
  };

  let {
    now,
    childId,
    recent,
    stats,
    streak,
    streakRecord,
    reminders,
    allergens
  }: {
    now: number;
    childId: string;
    recent: RecentEntry[];
    stats: Stats;
    streak: number;
    streakRecord: number;
    reminders: Reminder[];
    allergens: readonly AllergenStatusItem[];
  } = $props();

  // Actionable states only, and every one of them visible. The old version
  // also emitted up to three 'cleared' pills and relied on a horizontal
  // scroller, which pushed the genuinely actionable 'todo' pills off the edge
  // of a box with no scroll affordance. Cleared allergens are reassurance, so
  // they are now a count (see clearedCount) rather than pills competing for
  // the same row.
  const allergenPills = $derived.by(() => {
    const introduced = allergens.filter((a) => a.state !== 'todo');
    if (introduced.length === 0) return [];
    const toPill = (a: AllergenStatusItem, state: AllergenPillState) => ({
      id: a.id,
      label: a.label,
      state,
      // Only a real reaction has somewhere worth going: the entry page that
      // carries the reassurance copy and the 15/112 rail.
      href:
        a.worstEntryId !== null
          ? localizedHref(`/child/${childId}/foods/${a.worstEntryId}`)
          : undefined
    });
    return [
      ...introduced.filter((a) => a.state === 'reaction').map((a) => toPill(a, 'reaction')),
      ...introduced.filter((a) => a.state === 'inconfort').map((a) => toPill(a, 'inconfort')),
      ...introduced.filter((a) => a.state === 'fading').map((a) => toPill(a, 'fading')),
      ...allergens
        .filter((a) => a.state === 'todo' && isPriorityAllergen(a.id))
        .slice(0, 3)
        .map((a) => toPill(a, 'todo'))
    ];
  });

  const clearedCount = $derived(allergens.filter((a) => a.state === 'cleared').length);

  const observation = $derived(reminders[0]?.key.startsWith('observation-window:'));
  const loggedCount = $derived(allergens.filter((a) => a.state !== 'todo').length);
  const allergenHref = $derived(localizedHref(`/child/${childId}/foods?segment=allergens`));

  const handoffs = $derived([
    {
      href: localizedHref(`/child/${childId}/menu`),
      label: m.menuTitle(),
      icon: UtensilsCrossed,
      accent: 'bg-accent-lilac/30 text-tile-lilac-foreground dark:bg-accent-lilac/20'
    },
    {
      href: localizedHref(`/child/${childId}/report`),
      label: m.reportHandoffTitle(),
      icon: FileText,
      accent: 'bg-accent-sky/30 text-tile-sky-foreground dark:bg-accent-sky/20'
    }
  ]);
</script>

{#if observation}
  <ReminderStrip {reminders} />
{/if}
<div class="journal">
  <RecentFeed entries={recent} {childId} {now} />
  <div class="min-w-0">
    {#if stats.foodsIntroduced > 0}
      <StatTiles
        foodsIntroduced={stats.foodsIntroduced}
        weekCount={stats.weekCount}
        streakCurrent={streak}
        {streakRecord}
        {childId}
        {loggedCount}
        total={allergens.length}
        {allergenHref}
      />
    {/if}
    {#if !observation}
      <ReminderStrip {reminders} />
    {/if}
    <AllergensSnapshot items={allergenPills} {clearedCount} foodsHref={allergenHref} />
    <nav aria-label={m.aujourdhuiHandoffsLabel()}>
      <ul class="flex flex-col gap-2">
        {#each handoffs as handoff (handoff.href)}
          <li>
            <a
              href={handoff.href}
              class="flex items-center justify-between gap-3 rounded-tile bg-surface-2 px-3 py-3 transition-transform duration-base ease-soft active:scale-99 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span class="flex min-w-0 items-center gap-3">
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full {handoff.accent}"
                >
                  <handoff.icon size={18} aria-hidden="true" />
                </span>
                <span class="min-w-0 text-sm font-bold leading-tight">{handoff.label}</span>
              </span>
              <ChevronRight size={16} class="shrink-0 text-ink-soft" aria-hidden="true" />
            </a>
          </li>
        {/each}
      </ul>
    </nav>
  </div>
</div>

<style>
  .journal {
    display: grid;
    gap: 1.5rem;
  }
  @media (min-width: 48rem) {
    .journal {
      grid-template-columns: 1.6fr 1fr;
      gap: 4%;
    }
  }
  @media (min-width: 64rem) {
    .journal {
      grid-template-columns: 1.65fr 1fr;
      gap: 6%;
    }
  }
</style>
