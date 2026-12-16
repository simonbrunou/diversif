<script lang="ts">
  import Button from '#lib/components/ui/Button.svelte';
  import LocaleSwitcher from './LocaleSwitcher.svelte';
  import SharedTopBar from './SharedTopBar.svelte';
  import { page } from '$app/state';
  import type { SafeUser } from '#lib/types.js';
  import { Menu, X } from '@lucide/svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { localizedHref } from '#lib/utils/localized-href.js';

  let { user, firstChildId }: { user: SafeUser | null; firstChildId: number | null } = $props();

  let mobileOpen = $state(false);

  const navLinks = $derived([
    { href: localizedHref('/'), label: m.chromePublicHeaderNavHome() },
    { href: localizedHref('/guide'), label: m.chromePublicNavGuide() },
    { href: localizedHref('/allergens'), label: m.chromePublicNavAllergens() },
    { href: localizedHref('/sources'), label: m.chromePublicNavSources() }
  ]);

  const dashboardHref = $derived(
    firstChildId ? localizedHref(`/child/${firstChildId}`) : localizedHref('/')
  );

  function isActive(href: string): boolean {
    if (href === '/' || href === localizedHref('/')) return page.url.pathname === href;
    return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
  }
</script>

<SharedTopBar>
  <nav aria-label={m.chromePublicHeaderNavLabel()} class="hidden lg:block">
    <ul class="flex items-center gap-1 text-sm">
      {#each navLinks as l (l.href)}
        <li>
          <a
            href={l.href}
            aria-current={isActive(l.href) ? 'page' : undefined}
            class="rounded-full px-3 py-3 font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {l.label}
          </a>
        </li>
      {/each}
    </ul>
  </nav>

  <div class="hidden items-center gap-2 lg:flex">
    {#if user}
      <Button href={dashboardHref} variant="outline" size="sm">
        {m.chromePublicHeaderMyDashboard()}
      </Button>
      <Button href={localizedHref('/account')} variant="ghost" size="sm">
        {m.chromePublicHeaderMyAccount()}
      </Button>
    {:else}
      <Button href={localizedHref('/login')} variant="ghost" size="sm">
        {m.chromePublicNavLogin()}
      </Button>
      <Button href={localizedHref('/signup')} size="sm">{m.chromePublicHeaderNavSignup()}</Button>
    {/if}
    <LocaleSwitcher />
  </div>

  <button
    type="button"
    class="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
    aria-expanded={mobileOpen}
    aria-controls="public-mobile-nav"
    aria-label={mobileOpen ? m.chromePublicHeaderMenuClose() : m.chromePublicHeaderMenuOpen()}
    onclick={() => (mobileOpen = !mobileOpen)}
  >
    {#if mobileOpen}
      <X size={20} aria-hidden="true" />
    {:else}
      <Menu size={20} aria-hidden="true" />
    {/if}
  </button>

  {#snippet below()}
    {#if mobileOpen}
      <div id="public-mobile-nav" class="border-t bg-background lg:hidden">
        <div class="garden-wrap space-y-1 py-3">
          <ul class="grid gap-1 text-sm">
            {#each navLinks as l (l.href)}
              <li>
                <a
                  href={l.href}
                  aria-current={isActive(l.href) ? 'page' : undefined}
                  onclick={() => (mobileOpen = false)}
                  class="block rounded-full px-3 py-3 font-semibold text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground"
                >
                  {l.label}
                </a>
              </li>
            {/each}
          </ul>
          <div class="flex flex-wrap items-center gap-2 pt-2">
            {#if user}
              <Button href={dashboardHref} variant="outline" size="sm">
                {m.chromePublicHeaderMyDashboard()}
              </Button>
              <Button href={localizedHref('/account')} variant="ghost" size="sm">
                {m.chromePublicHeaderMyAccount()}
              </Button>
            {:else}
              <Button href={localizedHref('/login')} variant="ghost" size="sm">
                {m.chromePublicNavLogin()}
              </Button>
              <Button href={localizedHref('/signup')} size="sm">
                {m.chromePublicHeaderNavSignup()}
              </Button>
            {/if}
            <LocaleSwitcher />
          </div>
        </div>
      </div>
    {/if}
  {/snippet}
</SharedTopBar>
