<script lang="ts">
  import { ChevronRight } from '@lucide/svelte';
  import FoodPicture from '#lib/components/jardin/FoodPicture.svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { cn } from '#lib/utils/cn.js';
  import { type TextureKey } from '#lib/utils/textures.js';
  import { getTextureLabel } from '#lib/utils/texture-labels.js';

  type Status = 'ras' | 'inconfort' | 'reaction' | 'todo';
  let {
    name,
    category,
    tried,
    status,
    href,
    texture = null
  }: {
    name: string;
    category: string;
    tried: number;
    status: Status;
    href?: string;
    texture?: TextureKey | null;
  } = $props();

  const isUntried = $derived(tried === 0);
  const isLinkable = $derived(!isUntried && !!href);
  const baseClass = $derived(
    cn(
      'flex min-w-0 items-center gap-3 border-b py-3',
      isLinkable && 'group transition-colors hover:bg-surface-2'
    )
  );
</script>

{#snippet body()}
  <FoodPicture {name} {category} />
  <span class="min-w-0 flex-1">
    <strong class="block text-sm group-hover:underline">{name}</strong>
    <span class="mt-1 block text-xs tabular-nums text-ink-soft">
      {isUntried ? m.carnetFoodCardUntried() : m.carnetFoodCardTried({ count: String(tried) })}
      {#if texture && !isUntried}
        · {getTextureLabel(texture)}
      {/if}
    </span>
  </span>
  {#if isLinkable}<ChevronRight size={16} aria-hidden="true" />{/if}
{/snippet}

{#if isLinkable && href}
  <a {href} class={baseClass} data-category={category} data-status={status}>
    {@render body()}
  </a>
{:else}
  <article class={baseClass} data-category={category} data-status={status}>
    {@render body()}
  </article>
{/if}
