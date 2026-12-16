<script lang="ts">
  import type { Snippet } from 'svelte';
  import ChildSwitcherDrawer from '../ChildSwitcherDrawer.svelte';
  import ChildHeaderPill from '../ChildHeaderPill.svelte';
  import SharedTopBar from '../SharedTopBar.svelte';
  import JardinNav from './JardinNav.svelte';

  let {
    kids,
    currentChildId,
    currentPath,
    children
  }: {
    kids: { id: string; name: string; birthMonth: string }[];
    currentChildId?: string;
    currentPath: string;
    children: Snippet;
  } = $props();

  let switching = $state(false);
  const child = $derived(kids.find((kid) => kid.id === currentChildId));
  const navChildId = $derived(currentPath === '/account' ? kids[0]?.id : currentChildId);
  const showLog = $derived(!/^\/child\/[^/]+\/report(?:\/|$)/.test(currentPath));
  const wide = $derived(
    currentPath === '/account' || /^\/child\/[^/]+(?:\/(?:foods|guide))?$/.test(currentPath)
  );
</script>

<SharedTopBar>
  {#if navChildId}
    <JardinNav childId={navChildId} {currentPath} {showLog} />
  {/if}
  {#if child}
    <ChildHeaderPill {child} onSwitch={() => (switching = true)} />
  {/if}
</SharedTopBar>

<main id="main" class={['garden-wrap min-w-0 flex-1 text-sm', { wide, withNav: !!navChildId }]}>
  {@render children()}
</main>

{#if child}
  <ChildSwitcherDrawer bind:open={switching} {kids} currentChildId={child.id} />
{/if}

<style>
  main {
    padding-block: 1rem 3rem;
  }
  main:not(.wide) {
    max-width: 46rem;
  }
  @media (max-width: 47.99rem) {
    .withNav {
      padding-bottom: calc(8rem + env(safe-area-inset-bottom));
    }
    :global(html:has(main.withNav)) {
      scroll-padding-bottom: calc(8rem + env(safe-area-inset-bottom));
    }
  }
  @media (min-width: 48rem) {
    main {
      padding-block: 2rem 4rem;
    }
  }
  @media print {
    main,
    main:not(.wide) {
      padding: 0;
      width: 100%;
      max-width: none;
    }
  }
</style>
