<script lang="ts">
  import * as m from '#lib/paraglide/messages.js';
  import { localizedHref } from '#lib/utils/localized-href.js';
</script>

<a
  href={localizedHref('/')}
  class="inline-flex min-h-11 min-w-0 shrink-0 items-center gap-1 font-display text-2xl font-extrabold tracking-tighter lowercase md:text-3xl"
>
  <img src="/favicon.svg" width="36" height="36" alt="" class="-rotate-12" />
  {m.chromePublicHeaderBrand()}
</a>
