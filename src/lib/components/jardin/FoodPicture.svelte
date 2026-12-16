<script lang="ts" module>
  // Seed IDs are allocated by SQLite. Match the names used in the food catalogue.
  const drawings = new Map([
    ['Abricot', 'apricot'],
    ['Ananas', 'pineapple'],
    ['Artichaut (cœur)', 'artichoke'],
    ['Aubergine', 'aubergine'],
    ['Potiron', 'squash'],
    ['Tomate', 'tomato'],
    ['Poire', 'pear'],
    ['Carotte', 'carrot'],
    ['Avocat', 'avocado'],
    ['Brocoli', 'broccoli'],
    ['Banane', 'banana'],
    ['Pomme', 'apple'],
    ['Fraise', 'strawberry'],
    ['Œuf entier (bien cuit)', 'egg']
  ]);
</script>

<script lang="ts">
  import { getCategoryIcon } from '#lib/utils/categories.js';
  import pictures from './foods.svg?no-inline';

  let {
    name,
    category,
    compact = false
  }: {
    name: string;
    category: string;
    compact?: boolean;
  } = $props();
  const drawing = $derived(drawings.get(name));
  const Icon = $derived(getCategoryIcon(category));
</script>

<span
  class={['picture flex shrink-0 items-center justify-center rounded-full', { compact }]}
  aria-hidden="true"
>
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
    background: hsl(var(--surface-2));
  }
  @media (min-width: 64rem) {
    .picture {
      width: 3.5rem;
      height: 3.5rem;
      padding: 0.5rem;
    }
  }
  .compact {
    width: 2.25rem;
    height: 2.25rem;
    padding: 0.25rem;
  }
</style>
