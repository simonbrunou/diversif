<script lang="ts">
  import * as m from '#lib/paraglide/messages.js';
  import { Apple, Clock, ShieldCheck, BookOpen } from '@lucide/svelte';

  const features = $derived([
    {
      icon: Apple,
      title: m.landingFeatureCarnetTitle(),
      body: m.landingFeatureCarnetBody()
    },
    {
      icon: Clock,
      title: m.landingFeatureAllergensTitle(),
      body: m.landingFeatureAllergensBody()
    },
    {
      icon: ShieldCheck,
      title: m.landingFeatureCoparentsTitle(),
      body: m.landingFeatureCoparentsBody()
    },
    {
      icon: BookOpen,
      title: m.landingFeatureGuideTitle(),
      body: m.landingFeatureGuideBody()
    }
  ]);
</script>

<section class="garden-wrap py-9 md:py-14">
  <h2 class="font-display text-3xl font-bold tracking-tight">{m.landingFeaturesTitle()}</h2>
  <div class="mt-6 grid gap-6 sm:grid-cols-2 md:gap-9">
    {#each features as f (f.title)}
      <article class="flex items-start gap-4">
        <span class="grid size-12 shrink-0 place-items-center rounded-full bg-surface-2">
          <f.icon size={22} aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <h3 class="font-display text-xl font-bold leading-tight">{f.title}</h3>
          <p class="mt-1 text-sm leading-relaxed text-ink-soft">{f.body}</p>
        </div>
      </article>
    {/each}
  </div>
</section>
