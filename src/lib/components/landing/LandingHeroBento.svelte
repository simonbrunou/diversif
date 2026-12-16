<script lang="ts">
  import Button from '#lib/components/ui/Button.svelte';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import * as m from '#lib/paraglide/messages.js';
  import garden from '../jardin/garden.svg';
</script>

<section class="garden-wrap relative isolate mt-4 overflow-hidden rounded-hero md:mt-8">
  <img
    src={garden}
    alt=""
    width="1120"
    height="280"
    class="absolute right-0 bottom-0 -z-10 max-w-none dark:brightness-80"
  />
  <div class="copy">
    <h1
      class="font-display text-4xl leading-none font-bold tracking-tight text-balance lg:text-5xl"
    >
      {m.landingHeroTitle()}
    </h1>
    <p class="mt-4 text-sm leading-relaxed md:pr-3">{m.landingHeroBody()}</p>
    <div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
      <Button href={localizedHref('/signup')} size="lg">{m.landingHeroCtaCreateAccount()}</Button>
      <a
        href={localizedHref('/login')}
        class="inline-flex min-h-11 items-center text-sm font-semibold underline"
      >
        {m.landingHeroCtaLogin()}
      </a>
    </div>
  </div>
</section>

<style>
  section {
    background: hsl(var(--garden-sky));
  }
  img {
    width: min(185%, 57rem);
  }
  .copy {
    padding: 2rem 6% min(49%, 15rem);
  }
  @media (min-width: 48rem) {
    img {
      width: 107%;
    }
    .copy {
      padding: 3.5rem 50% 5rem 5%;
    }
  }
</style>
