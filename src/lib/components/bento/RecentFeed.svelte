<script lang="ts">
  import Button from '#lib/components/ui/Button.svelte';
  import FoodPicture from '../jardin/FoodPicture.svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { getLocale } from '#lib/paraglide/runtime.js';
  import { formatDate, formatTime } from '#lib/utils/dates.js';
  import { parisDaysAgo } from '#lib/utils/civil-calendar.js';
  import { PARIS_TIME_ZONE } from '#lib/utils/paris-date.js';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import type { RecentEntry } from '#lib/types.js';
  import { getTextureLabel } from '#lib/utils/texture-labels.js';
  import { groupByMeal, type MealGroup } from '#lib/utils/meals.js';
  import { UtensilsCrossed, ChevronRight, Pencil, Plus, FaceSlightlySmiling } from '@lucide/svelte';

  let { entries, childId, now }: { entries: RecentEntry[]; childId: string; now: number } =
    $props();

  const reactions = {
    ras: { label: m.reactionsLabelRas, color: 'bg-tile-mint text-tile-mint-foreground' },
    reaction: { label: m.reactionsLabelReaction, color: 'bg-reaction-reaction text-reaction-reaction-foreground' },
    inconfort: { label: m.reactionsLabelInconfort, color: 'bg-tile-butter text-tile-butter-foreground' }
  };
  const visible = $derived(groupByMeal(entries).slice(0, 5));
  const options = { timeZone: PARIS_TIME_ZONE };

  function dayLabel(at: number) {
    const days = parisDaysAgo(at, now);
    if (days === 0) return m.chromeTabsAujourdhui();
    if (days === 1) return m.aujourdhuiYesterday();
    return formatDate(at, getLocale(), options);
  }

  function destination(meal: MealGroup<RecentEntry>) {
    const id = meal.members[0].id;
    return localizedHref(
      meal.members.length > 1
        ? `/child/${childId}/log/${id}?from=dashboard`
        : `/child/${childId}/foods/${id}`
    );
  }
</script>

<section class="min-w-0">
  <div class="flex flex-wrap items-center justify-between gap-x-2">
    <h2 class="min-w-0 font-display text-2xl font-bold tracking-tight lg:text-3xl">
      {m.aujourdhuiRecentTitle()}
    </h2>
    {#if visible.length}
      <a
        class="inline-flex min-h-11 min-w-0 items-center gap-1 text-xs font-semibold hover:underline md:text-sm"
        href={localizedHref(`/child/${childId}/foods`)}
      >
        {m.aujourdhuiSeeLog()}
        <ChevronRight size={16} aria-hidden="true" />
      </a>
    {/if}
  </div>
  {#if visible.length === 0}
    <div class="flex flex-col items-center gap-2 py-10 text-center">
      <UtensilsCrossed size={26} aria-hidden="true" />
      <h3 class="text-sm font-bold">{m.aujourdhuiRecentEmpty()}</h3>
      <p class="text-xs text-ink-soft">{m.aujourdhuiRecentEmptyBody()}</p>
      <Button
        href={localizedHref(`/child/${childId}/log`)}
        variant="tile-mint"
        class="mt-4 gap-1.5"
      >
        <Plus size={16} aria-hidden="true" />
        {m.aujourdhuiRecentEmptyCta()}
      </Button>
    </div>
  {:else}
    <ul>
      {#each visible as group, i (group.members[0].id)}
        {@const first = group.members[0]}
        {@const multiple = group.members.length > 1}
        {@const day = dayLabel(group.givenAt)}
        <li>
          {#if !i || day !== dayLabel(visible[i - 1].givenAt)}
            <h3 class="mt-3 text-xs font-semibold">{day}</h3>
          {/if}
          <a
            href={destination(group)}
            data-testid={multiple ? 'feed-row-edit' : 'feed-row-detail'}
            class="meal"
          >
            <time
              class="text-xs font-semibold tabular-nums lg:text-sm"
              datetime={new Date(group.givenAt).toISOString()}
            >
              {formatTime(group.givenAt, getLocale(), options)}
            </time>
            <FoodPicture entry={first} />
            <span class="who flex min-w-0 flex-col gap-1">
              <strong>{group.members.map((r) => r.foodName).join(', ')}</strong>
              <span class="meta text-xs">
                {#if first.texture && !multiple}{getTextureLabel(first.texture)} ·
                {/if}
                <span class="inline-block">
                  {m.aujourdhuiRecentLoggedBy({ name: first.loggedByName })}
                </span>
              </span>
            </span>
            <span
              class={[
                'status flex w-fit items-center gap-1 rounded-full px-2 py-1 text-2xs font-semibold lg:text-xs',
                  reactions[group.worst].color
              ]}
            >
              {#if group.worst === 'ras'}
                <FaceSlightlySmiling size={15} aria-hidden="true" />
              {/if}
              {reactions[group.worst].label()}
            </span>
            {#if multiple}
              <Pencil size={16} class="hidden lg:block" aria-hidden="true" />
            {:else}
              <ChevronRight size={16} class="hidden lg:block" aria-hidden="true" />
            {/if}
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  h3,
  .meta {
    color: var(--garden-muted);
  }
  .meal {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.5rem;
    padding-block: 0.875rem;
  }
  .meal:first-child {
    border-top: 1px solid var(--garden-line);
  }
  .meal:hover strong {
    text-decoration: underline;
  }
  time {
    min-width: 2.5rem;
  }
  @media (min-width: 64rem) {
    .meal {
      grid-template-columns: auto auto minmax(0, 1fr) auto auto;
      gap: 1rem;
    }
  }
  @media (max-width: 23rem) {
    .meal {
      grid-template-columns: auto auto minmax(0, 1fr);
    }
    .status {
      grid-column: 3;
    }
  }
  @media (max-width: 17rem) {
    .meal {
      display: flex;
      flex-wrap: wrap;
    }
    .who {
      flex-basis: 100%;
    }
  }
</style>
