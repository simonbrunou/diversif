<script lang="ts">
  import * as m from '#lib/paraglide/messages.js';
  import { localizedHref } from '#lib/utils/localized-href.js';
</script>

<section class="garden-wrap pt-12">
  <div class="mx-auto max-w-3xl text-center">
    <h2 class="font-display text-2xl font-bold tracking-tight">{m.landingClosingCtaTitle()}</h2>
    <a
      href={localizedHref('/signup')}
      class="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-transform duration-base ease-soft active:scale-99"
    >
      {m.landingClosingCtaButton()}
    </a>
  </div>
</section>
