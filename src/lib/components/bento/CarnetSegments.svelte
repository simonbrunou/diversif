<script lang="ts" module>
  export type Segment = 'all' | 'categories' | 'allergens' | 'stats';

  type Entry = {
    id: Segment;
    labelKey: 'carnetSegmentsTous' | 'carnetSegmentsCategories' | 'carnetSegmentsAllergenes' | 'carnetSegmentsBilan';
    query: string;
  };

  export const SEGMENTS: Entry[] = [
    { id: 'all', labelKey: 'carnetSegmentsTous', query: '' },
    { id: 'categories', labelKey: 'carnetSegmentsCategories', query: '?segment=categories' },
    { id: 'allergens', labelKey: 'carnetSegmentsAllergenes', query: '?segment=allergens' },
    { id: 'stats', labelKey: 'carnetSegmentsBilan', query: '?segment=stats' }
  ];
</script>

<script lang="ts">
  import * as m from '#lib/paraglide/messages.js';
  import { cn } from '#lib/utils/cn.js';
  import { localizedHref } from '#lib/utils/localized-href.js';

  let {
    childId,
    currentSegment
  }: { childId: string; currentSegment: Segment } = $props();
</script>

<nav
  aria-label={m.carnetSegmentsAriaLabel()}
  class="mb-4 grid grid-cols-2 gap-1 rounded-tile bg-surface-2 p-1 min-[22rem]:grid-cols-4 min-[22rem]:rounded-full"
>
  {#each SEGMENTS as seg (seg.id)}
    {@const active = seg.id === currentSegment}
    <a
      href={localizedHref(`/child/${childId}/foods${seg.query}`)}
      aria-current={active ? 'page' : undefined}
      data-sveltekit-reset="false"
      data-sveltekit-replacestate
      class={cn(
        'flex min-h-11 flex-1 items-center justify-center rounded-full px-1 text-center text-xs md:text-sm font-semibold transition-colors duration-base ease-soft active:scale-97',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        active ? 'bg-primary text-primary-foreground' : 'text-ink-soft hover:text-foreground'
      )}
    >
      {m[seg.labelKey]()}
    </a>
  {/each}
</nav>
