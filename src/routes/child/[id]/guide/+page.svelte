<script lang="ts">
  import PageHeading from '#lib/components/jardin/PageHeading.svelte';
  import DiscoverBento from '#lib/components/bento/DiscoverBento.svelte';
  import PageTitle from '#lib/components/PageTitle.svelte';
  import Callout from '#lib/components/ui/Callout.svelte';
  import LinkRow from '#lib/components/ui/LinkRow.svelte';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import * as m from '#lib/paraglide/messages.js';
  import { BookOpen, ChevronRight, Lightbulb } from '@lucide/svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<PageTitle
  title={m.chromeChildPageTitle({ page: m.chromeTabsDecouvrir(), name: data.child.name })}
/>

<PageHeading scene="explore" title={m.chromeTabsDecouvrir()} />

{#if data.ageMonths < 4}
  <Callout variant="info" class="mb-3">
    <strong>{m.preDiversificationTitle()}</strong>
    {m.preDiversificationBody()}
  </Callout>
{/if}

<div class="grid items-start gap-4 md:grid-cols-5 md:gap-8">
  <div class="min-w-0 md:col-span-3">
    <DiscoverBento stages={data.stages} activeStageId={data.currentStageId} />
  </div>
  <div class="min-w-0 md:col-span-2">
    <LinkRow
      href={localizedHref(`/child/${data.child.id}/suggestions`)}
      variant="surface"
      lift
      class="mb-3 bg-surface-2 shadow-none"
    >
      <Lightbulb size={18} class="shrink-0" aria-hidden="true" />
      <span class="min-w-0 flex-1">
        <span class="block text-sm font-bold leading-tight">{m.decouvrirSuggestionsTitle()}</span>
        <span class="mt-0.5 block text-xs text-ink-soft">{m.decouvrirSuggestionsBody()}</span>
      </span>
      <ChevronRight size={16} class="shrink-0 text-ink-soft" aria-hidden="true" />
    </LinkRow>

    <LinkRow href={localizedHref('/guide')} variant="surface" lift class="mb-3 border shadow-none">
      <BookOpen size={18} class="shrink-0 text-ink-soft" aria-hidden="true" />
      <span class="flex-1 text-sm font-bold leading-tight">{m.decouvrirFullGuideLink()}</span>
      <ChevronRight size={16} class="shrink-0 text-ink-soft" aria-hidden="true" />
    </LinkRow>

    <Callout variant="info" class="mt-4">{m.guideMedicalDisclaimer()}</Callout>
  </div>
</div>
