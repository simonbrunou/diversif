<script lang="ts">
  import type { Snippet } from 'svelte';
  import * as m from '#lib/paraglide/messages.js';
  import Wordmark from '../jardin/Wordmark.svelte';
  import garden from '../jardin/garden.svg';

  let {
    title,
    subtitle,
    children
  }: {
    title: string;
    subtitle: string;
    children: Snippet;
  } = $props();
</script>

<div class="garden-wrap grid flex-1 items-center py-3 md:py-6 lg:grid-cols-2 lg:gap-16">
  <div class="landscape relative hidden self-stretch overflow-hidden rounded-hero lg:block">
    <p class="p-12 font-display text-5xl leading-tight font-bold tracking-tight text-balance">
      {m.landingHeroTitle()}
    </p>
    <img
      class="absolute right-0 bottom-0 max-w-none dark:brightness-80"
      src={garden}
      alt=""
      width="1120"
      height="280"
    />
  </div>
  <article class="mx-auto w-full max-w-md md:px-2 md:py-4">
    <Wordmark />
    <h1 class="mt-2 font-display text-3xl leading-tight font-bold md:mt-9 md:text-4xl">{title}</h1>
    {#if subtitle}
      <p class="mt-2 text-sm text-ink-soft">{subtitle}</p>
    {/if}
    <div class="mt-3 md:mt-6">
      {@render children()}
    </div>
  </article>
</div>

<style>
  .landscape {
    background: hsl(var(--garden-sky));
    max-height: 40rem;
    margin-block: auto;
    height: 100%;
    min-height: 34rem;
  }
  img {
    width: 202%;
  }
</style>
