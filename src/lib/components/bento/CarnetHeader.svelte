<script lang="ts">
  import PageHeading from '#lib/components/jardin/PageHeading.svelte';
  import * as m from '#lib/paraglide/messages.js';

  let { foodCount, categoryCount }: { foodCount: number; categoryCount: number } = $props();

  const foodsLabel = $derived(
    foodCount === 1 ? m.carnetSubFoodsOne() : m.carnetSubFoodsOther({ count: String(foodCount) })
  );
  const categoriesLabel = $derived(
    categoryCount === 1
      ? m.carnetSubCategoriesOne()
      : m.carnetSubCategoriesOther({ count: String(categoryCount) })
  );
</script>

<PageHeading
  scene="journal"
  title={m.carnetTitle()}
  subtitle={`${foodsLabel} · ${categoriesLabel}`}
/>
