<script lang="ts">
  import type { Snippet } from 'svelte';
  import scenes from './scenes.svg?no-inline';

  let {
    title,
    subtitle,
    scene,
    children
  }: {
    title?: string;
    children?: Snippet;
    subtitle?: string;
    scene: 'journal' | 'explore' | 'family';
  } = $props();
</script>

<header
  class="relative isolate mb-5 overflow-hidden rounded-hero py-5 pl-5 md:mb-7 md:py-9 md:pl-9"
  data-scene={scene}
>
  {#if children}
    {@render children()}
  {:else}
    <h1 class="min-w-0 font-display text-3xl font-bold leading-tight tracking-tight md:text-4xl">
      {title}
    </h1>
  {/if}
  {#if subtitle}
    <p class="mt-1 min-w-0 text-xs font-medium tabular-nums md:text-sm">{subtitle}</p>
  {/if}
  <svg
    preserveAspectRatio="xMaxYMax meet"
    aria-hidden="true"
    viewBox="0 0 320 120"
    class="absolute right-0 bottom-0 -z-10 dark:brightness-85"
  >
    <use href={scenes + '#' + scene} />
  </svg>
</header>

<style>
  header {
    background: hsl(var(--garden-sky));
    padding-right: min(42%, 23rem);
    min-height: 6rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  [data-scene='family'] {
    background: hsl(var(--surface-2));
  }
  [data-scene='explore'] {
    background: hsl(var(--tile-butter) / 0.6);
  }
  svg {
    width: min(47%, 22rem);
    max-height: 100%;
  }
  @media (max-width: 24rem) {
    header {
      padding-right: 1rem;
      padding-bottom: 3.75rem;
    }
    svg {
      width: 10rem;
    }
  }
</style>
