<script lang="ts">
  import Modal from './ui/Modal.svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import { Plus, Check } from '@lucide/svelte';

  type Child = { id: string; name: string; birthMonth: string };

  let {
    open = $bindable(false),
    kids,
    currentChildId
  }: { open: boolean; kids: Child[]; currentChildId: string } = $props();
</script>

<Modal bind:open side="right" title={m.chromeChildSwitcherTitle()}>
  <ul class="mt-3 flex flex-col gap-2">
    {#each kids as child (child.id)}
      <li>
        <a
          href={localizedHref(`/child/${child.id}`)}
          class="flex items-center gap-3 rounded-tile border border-border/60 bg-canvas px-3 py-2 hover:bg-surface-2"
          aria-current={child.id === currentChildId ? 'page' : undefined}
          onclick={() => (open = false)}
        >
          <span
            class="bg-surface-2 font-display font-bold flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary-strong"
            aria-hidden="true"
          >
            {Array.from(child.name)[0]}
          </span>
          <span class="min-w-0 flex-1 font-bold">{child.name}</span>
          {#if child.id === currentChildId}
            <Check size={16} class="text-primary" aria-hidden="true" />
          {/if}
        </a>
      </li>
    {/each}
    <li>
      <a
        href={localizedHref('/child/new')}
        class="flex items-center gap-3 rounded-tile border border-dashed border-border bg-canvas px-3 py-2 text-ink-soft hover:bg-surface-2"
        onclick={() => (open = false)}
      >
        <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2">
          <Plus size={16} aria-hidden="true" />
        </span>
        <span class="font-semibold">{m.chromeChildSwitcherAdd()}</span>
      </a>
    </li>
  </ul>
</Modal>
