<script lang="ts">
  import SectionHeader from '#lib/components/ui/SectionHeader.svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { ChevronRight } from '@lucide/svelte';
  import { cn } from '#lib/utils/cn.js';

  type Stage = { id: string; title: string; oneLiner: string };

  let {
    stages,
    activeStageId,
    onOpen
  }: { stages: Stage[]; activeStageId: string; onOpen: (id: string) => void } = $props();
</script>

<section class="mb-3">
  <SectionHeader>{m.decouvrirStagesTitle()}</SectionHeader>
  <div class="grid gap-2">
    {#each stages as stage (stage.id)}
      {@const active = stage.id === activeStageId}
      <!-- No aria-label: the tile's name is its title then its one-liner, the
           text a speech-input user sees (WCAG 2.5.3, #693). aria-current
           marks the current stage. -->
      <button
        type="button"
        onclick={() => onOpen(stage.id)}
        aria-current={active ? 'step' : undefined}
        class={cn(
          'flex items-center gap-4 rounded-tile p-4 text-left transition-colors hover:bg-surface-2',
          active ? 'bg-surface-2 ring-2 ring-primary' : 'bg-surface'
        )}
      >
        <span class="min-w-0 flex-1">
          <span class="block font-display text-xl font-bold tracking-tight leading-tight">
            {stage.title}
          </span>
          <span class="mt-1 block text-sm text-ink-soft">{stage.oneLiner}</span>
        </span>
        <ChevronRight class="shrink-0" size={18} aria-hidden="true" />
      </button>
    {/each}
  </div>
</section>
