<script lang="ts">
  import * as m from '#lib/paraglide/messages.js';
  import { EyeOff, BookOpen, Lock } from '@lucide/svelte';

  const PILLARS = [
    { icon: EyeOff, key: 'landingTrustPillarNoAnalytics' as const },
    { icon: BookOpen, key: 'landingTrustPillarSources' as const },
    { icon: Lock, key: 'landingTrustPillarOwnership' as const }
  ];
</script>

<section class="garden-wrap mt-6 rounded-hero bg-surface-2 px-6 py-9 sm:px-10">
  <div class="text-center">
    <h2 class="font-display text-2xl font-bold tracking-tight">
      {m.landingTrustTitle()}
    </h2>
    <ul class="mt-6 grid gap-3 sm:grid-cols-3">
      {#each PILLARS as p (p.key)}
        <li class="flex items-center justify-center gap-3 text-left">
          <p.icon size={18} class="shrink-0 text-primary" aria-hidden="true" />
          <span class="min-w-0 text-sm font-bold leading-tight">{m[p.key]()}</span>
        </li>
      {/each}
    </ul>
  </div>
</section>
