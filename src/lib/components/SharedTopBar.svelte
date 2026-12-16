<script lang="ts">
  import type { Snippet } from 'svelte';
  import Wordmark from './jardin/Wordmark.svelte';

  let { children, below }: { children?: Snippet; below?: Snippet } = $props();
</script>

<header data-no-print class="border-b bg-canvas">
  <div
    class="garden-wrap flex min-h-16 flex-wrap items-center md:flex-nowrap justify-between gap-2 py-2 md:min-h-21"
  >
    <Wordmark />
    {#if children}{@render children()}{/if}
  </div>
  {#if below}{@render below()}{/if}
</header>

<style>
  header :global(a[aria-current='page']) {
    text-decoration: underline 2px;
    text-underline-offset: 0.25em;
  }
</style>
