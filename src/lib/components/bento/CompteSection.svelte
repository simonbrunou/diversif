<script lang="ts">
  import LinkRow from '#lib/components/ui/LinkRow.svelte';
  import SectionHeader from '#lib/components/ui/SectionHeader.svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import { ChevronRight, KeyRound, Languages, Lock, LogOut, Moon, User } from '@lucide/svelte';

  let {
    passkeyCount,
    locale,
    theme
  }: { passkeyCount: number; locale: 'fr' | 'en'; theme: 'system' | 'light' | 'dark' } = $props();

  const passkeyMeta = $derived(
    passkeyCount === 1
      ? m.profilComptePasskeysDeviceSingular()
      : m.profilComptePasskeysDevicesPlural({ count: String(passkeyCount) })
  );

  const themeMeta = $derived(
    theme === 'light'
      ? m.profilCompteThemeValueLight()
      : theme === 'dark'
        ? m.profilCompteThemeValueDark()
        : m.profilCompteThemeValueSystem()
  );

  const rows = $derived([
    {
      key: 'profile',
      icon: User,
      label: m.profilCompteProfile(),
      meta: '',
      href: localizedHref('/account/profile')
    },
    {
      key: 'passkeys',
      icon: KeyRound,
      label: m.profilComptePasskeys(),
      meta: passkeyMeta,
      href: localizedHref('/account/passkeys')
    },
    {
      key: 'password',
      icon: Lock,
      label: m.profilComptePassword(),
      meta: '',
      href: localizedHref('/account/password')
    },
    {
      key: 'langue',
      icon: Languages,
      label: m.profilCompteLangue(),
      meta: locale.toUpperCase(),
      href: localizedHref('/account/locale')
    },
    {
      key: 'theme',
      icon: Moon,
      label: m.profilCompteTheme(),
      meta: themeMeta,
      href: localizedHref('/account/theme')
    },
    {
      key: 'sessions',
      icon: LogOut,
      label: m.profilCompteSessions(),
      meta: '',
      href: localizedHref('/account/sessions')
    }
  ]);
</script>

<section class="mb-3">
  <SectionHeader>{m.profilCompteTitle()}</SectionHeader>
  <ul class="divide-y rounded-hero bg-surface-2 px-4">
    {#each rows as row (row.key)}
      <li>
        <LinkRow href={row.href} class="min-h-14 bg-transparent px-0 shadow-none hover:underline">
          <row.icon size={18} class="text-ink-soft" aria-hidden="true" />
          <span class="min-w-0 flex-1 text-sm font-semibold">{row.label}</span>
          {#if row.meta}
            <span class="min-w-0 text-right text-xs text-ink-soft">{row.meta}</span>
          {/if}
          <ChevronRight size={16} class="text-ink-soft" aria-hidden="true" />
        </LinkRow>
      </li>
    {/each}
  </ul>
</section>
