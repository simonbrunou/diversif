<script lang="ts">
  import { getCategoryIcon } from '#lib/utils/categories.js';
  import type { RecentEntry } from '#lib/types.js';
  import pictures from './foods.svg?no-inline';

  // Seed IDs are allocated by SQLite. Match the names used in the food catalogue.
  const drawings = new Map([
    ['Poire', 'pear'],
    ['Carotte', 'carrot'],
    ['Avocat', 'avocado'],
    ['Brocoli', 'broccoli'],
    ['Banane', 'banana'],
    ['Pomme', 'apple'],
    ['Fraise', 'strawberry'],
    ['Œuf entier (bien cuit)', 'egg']
  ]);
  let { entry }: { entry: RecentEntry } = $props();
  const drawing = $derived(drawings.get(entry.foodName));
  const Icon = $derived(getCategoryIcon(entry.category));
</script>

<span class="picture flex shrink-0 items-center justify-center rounded-full" aria-hidden="true">
  {#if drawing}
    <svg viewBox="0 0 100 100" class="size-full">
      <use href={pictures + '#' + drawing} />
    </svg>
  {:else}
    <Icon size={22} />
  {/if}
</span>

<style>
  .picture {
    width: 3rem;
    height: 3rem;
    padding: 0.375rem;
    background: var(--garden-panel);
  }
  @media (min-width: 64rem) {
    .picture {
      width: 3.5rem;
      height: 3.5rem;
      padding: 0.5rem;
    }
  }
</style>
