<!-- src/lib/components/bento/CarnetCategories.svelte -->
<script lang="ts">
  import FoodCard from './FoodCard.svelte';
  import EmptyHint from '#lib/components/ui/EmptyHint.svelte';
  import { CATEGORY_IDS, getCategoryLabel } from '#lib/utils/categories.js';
  import * as m from '#lib/paraglide/messages.js';

  type Food = {
    id: number;
    name: string;
    category: string;
    tried: number;
    status: 'ras' | 'inconfort' | 'reaction' | 'todo';
  };

  let { foods }: { foods: Food[] } = $props();

  const grouped = $derived(
    foods.reduce<Record<string, Food[]>>((acc, f) => {
      (acc[f.category] ??= []).push(f);
      return acc;
    }, {})
  );

  // Curated CATEGORIES order like the combobox and guide — alphabetical raw
  // ids would scramble once labels are localized. Ids outside CATEGORY_IDS
  // can't be produced by the server today, but if legacy data carries one it
  // must still render (at the end) rather than silently hide its foods.
  const categories = $derived([
    ...CATEGORY_IDS.filter((id) => id in grouped),
    ...Object.keys(grouped)
      .filter((id) => !CATEGORY_IDS.includes(id))
      .sort()
  ]);
</script>

{#if categories.length === 0}
  <EmptyHint class="p-4">{m.carnetCategoriesEmpty()}</EmptyHint>
{:else}
  <div class="flex flex-col gap-2">
    {#each categories as cat (cat)}
      <details data-category={cat} class="rounded-tile border bg-surface px-4">
        <summary class="cursor-pointer py-4 font-sans text-sm font-bold">
          {getCategoryLabel(cat)} <span class="tabular-nums">({grouped[cat].length})</span>
        </summary>
        <div class="grid gap-x-6 pb-3 sm:grid-cols-2 lg:grid-cols-3">
          {#each grouped[cat] as f (f.id)}
            <FoodCard name={f.name} category={f.category} tried={f.tried} status={f.status} />
          {/each}
        </div>
      </details>
    {/each}
  </div>
{/if}
