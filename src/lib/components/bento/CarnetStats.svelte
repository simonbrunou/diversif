<script lang="ts">
  import Card from '#lib/components/ui/Card.svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { getLocale } from '#lib/paraglide/runtime.js';
  import { lastDays, parisDayOf, utcMidnightOf } from '#lib/utils/civil-calendar.js';
  import { PARIS_TIME_ZONE } from '#lib/utils/paris-date.js';

  let {
    diversityScore,
    distinctFoods,
    texturesTried,
    weeklyEntries,
    anchorUtc
  }: {
    diversityScore: number;
    distinctFoods: number;
    texturesTried: number;
    weeklyEntries: number[];
    anchorUtc?: number;
  } = $props();

  const max = $derived(weeklyEntries.length === 0 ? 1 : Math.max(1, ...weeklyEntries));

  // Single-letter weekday in the active locale, one per bucket. The server
  // (loadWeeklyEntries) buckets by Europe/Paris calendar day with the last
  // bucket pinned to `anchorUtc` (the instant naming today's Paris date at
  // request time — see utcMidnightOf). Format the labels off that
  // same anchor, in the same Europe/Paris zone, so the bars and their labels
  // describe the same civil dates even when the page hydrates after a
  // midnight rollover — otherwise labels would shift one day while the bars
  // stayed put, and SSR/CSR would diverge.
  //
  // Two formats off the same anchor: `narrow` for the visual axis, where seven
  // single letters are the point, and `long` for each bar's accessible name.
  // French narrow weekdays are L M M J V S D — mardi and mercredi are both
  // "M" — so an accessible name built from the narrow form leaves two of every
  // seven bars indistinguishable, and the visual axis that would disambiguate
  // them is aria-hidden.
  const dayFormats = $derived.by(() => {
    const opts = { timeZone: PARIS_TIME_ZONE };
    const narrow = new Intl.DateTimeFormat(getLocale(), { weekday: 'narrow', ...opts });
    const long = new Intl.DateTimeFormat(getLocale(), { weekday: 'long', ...opts });
    // Fallback for a use without an anchor: still Europe/Paris-anchored, just
    // recomputed from the current instant instead of the server-provided
    // anchor.
    const today = parisDayOf(anchorUtc ?? Date.now());
    const days = lastDays(weeklyEntries.length, today).map((day) => utcMidnightOf(day));
    return {
      narrow: days.map((d) => narrow.format(d)),
      long: days.map((d) => long.format(d))
    };
  });
  const dayLabels = $derived(dayFormats.narrow);

  function logsLabel(count: number): string {
    return count === 1 ? m.carnetBilanLogsOne() : m.carnetBilanLogsOther({ count: String(count) });
  }
</script>

<div class="flex flex-col gap-3">
  <div class="grid rounded-hero bg-surface-2 min-[22rem]:grid-cols-3">
    <Card
      as="article"
      class="border-0 bg-transparent p-3 shadow-none md:p-5"
      aria-label={m.carnetBilanDiversity()}
    >
      <p class="text-sm font-semibold text-ink-soft">
        {m.carnetBilanDiversity()}
      </p>
      <p class="mt-1 text-numeric font-extrabold leading-none tabular-nums">{diversityScore}</p>
      <p class="mt-1 text-2xs leading-tight text-ink-soft">
        {m.carnetBilanDiversityCaption()}
      </p>
    </Card>
    <Card
      as="article"
      class="border-0 bg-transparent p-3 shadow-none md:p-5"
      aria-label={m.carnetBilanFoods()}
    >
      <p class="text-sm font-semibold text-ink-soft">
        {m.carnetBilanFoods()}
      </p>
      <p class="mt-1 text-numeric font-extrabold leading-none tabular-nums">{distinctFoods}</p>
    </Card>
    <Card
      as="article"
      class="border-0 bg-transparent p-3 shadow-none md:p-5"
      aria-label={m.carnetBilanTextures()}
    >
      <p class="text-sm font-semibold text-ink-soft">
        {m.carnetBilanTextures()}
      </p>
      <p class="mt-1 text-numeric font-extrabold leading-none tabular-nums">
        {texturesTried}<span class="text-sm font-normal">/6</span>
      </p>
    </Card>
  </div>
  {#if weeklyEntries.length > 0}
    <article class="rounded-tile border p-4">
      <p class="mb-3 text-sm font-semibold text-ink-soft">{m.carnetBilanLast7Days()}</p>
      <!--
        role="list"/"listitem" is required, not decoration: axe flagged
        `aria-prohibited-attr` (serious, 7 nodes) because `aria-label` on a
        bare <div> is discarded, so every one of these per-day counts was
        silently unavailable to a screen reader. listitem permits naming, and
        a list is what this actually is — seven daily totals.
      -->
      <div role="list" class="flex h-20 items-end gap-1">
        {#each weeklyEntries as count, i (i)}
          <div
            data-bar
            role="listitem"
            class="flex-1 rounded-t bg-primary/60"
            style={`height: ${Math.max(2, (count / max) * 100)}%`}
            aria-label="{dayFormats.long[i]} · {logsLabel(count)}"
          ></div>
        {/each}
      </div>
      <!-- Each bar's accessible name already carries its day, so this visual
           axis would otherwise be announced a second time. -->
      <div aria-hidden="true" class="mt-1 flex gap-1 text-2xs uppercase text-ink-soft">
        {#each weeklyEntries as _, i (i)}
          <span data-day class="flex-1 text-center">{dayLabels[i]}</span>
        {/each}
      </div>
    </article>
  {/if}
</div>
