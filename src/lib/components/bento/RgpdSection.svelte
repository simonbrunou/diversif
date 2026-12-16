<script lang="ts">
  import LinkRow from '#lib/components/ui/LinkRow.svelte';
  import SectionHeader from '#lib/components/ui/SectionHeader.svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import { Download, Trash } from '@lucide/svelte';
</script>

<section class="mb-3">
  <SectionHeader>{m.profilRgpdTitle()}</SectionHeader>
  <LinkRow href={localizedHref('/account/export')} class="mb-2 border shadow-none">
    <Download size={18} class="text-ink-soft" aria-hidden="true" />
    <span class="flex-1 text-sm font-bold">{m.profilRgpdExport()}</span>
  </LinkRow>
  <LinkRow href={localizedHref('/account/delete')} class="border shadow-none">
    <Trash size={18} class="text-ink-soft" aria-hidden="true" />
    <span class="flex-1 text-sm font-bold">{m.profilRgpdDelete()}</span>
  </LinkRow>
</section>
