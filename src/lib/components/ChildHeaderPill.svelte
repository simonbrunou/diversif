<script lang="ts">
  import { page } from '$app/state';
  import * as m from '#lib/paraglide/messages.js';
  import { ChevronDown } from '@lucide/svelte';
  import { ageInMonths } from '#lib/utils/age.js';

  type Child = {
    id: string;
    name: string;
    birthMonth: string;
  };

  let { child, onSwitch }: { child: Child; onSwitch: () => void } = $props();

  const ageMonths = $derived(
    typeof page.data.ageMonths === 'number' ? page.data.ageMonths : ageInMonths(child.birthMonth)
  );
  const ageLabel = $derived(
    ageMonths === 1 ? m.childAgeMonthsOne() : m.childAgeMonthsOther({ months: ageMonths })
  );
</script>

<button
  type="button"
  class="child flex min-h-11 min-w-0 tabular-nums items-center gap-2 text-left text-xs font-semibold md:text-sm"
  onclick={onSwitch}
  aria-haspopup="dialog"
>
  <span
    class="initial bg-surface-2 flex size-8 shrink-0 items-center justify-center rounded-full font-display text-xl"
    aria-hidden="true"
  >
    {Array.from(child.name)[0]}
  </span>
  <span aria-hidden="true" class="min-w-0">{child.name}, {ageLabel}</span>
  <span class="sr-only">{m.chromeHeaderChangeChild({ name: child.name, age: ageLabel })}</span>
  <ChevronDown size={16} class="shrink-0" aria-hidden="true" />
</button>

<style>
  .child {
    max-width: 52%;
  }
  @media (max-width: 22rem) {
    .child {
      max-width: 100%;
    }
    .initial {
      display: none;
    }
  }
  @media (min-width: 48rem) {
    .child {
      max-width: 22%;
    }
  }
</style>
