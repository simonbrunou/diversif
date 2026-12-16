<script lang="ts">
  import FoodCard from './FoodCard.svelte';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import type { TextureKey } from '#lib/utils/textures.js';

  type Item = {
    id: number;
    name: string;
    category: string;
    tried: number;
    status: 'ras' | 'inconfort' | 'reaction' | 'todo';
    lastEntryId?: number | null;
    lastTexture?: TextureKey | null;
  };

  let { items, childId }: { items: Item[]; childId?: string } = $props();
</script>

<div class="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
  {#each items as item (item.id)}
    <FoodCard
      name={item.name}
      category={item.category}
      tried={item.tried}
      status={item.status}
      texture={item.lastTexture ?? null}
      href={childId && item.lastEntryId != null
        ? localizedHref(`/child/${childId}/foods/${item.lastEntryId}`)
        : undefined}
    />
  {/each}
</div>
