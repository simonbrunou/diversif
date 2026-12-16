<script lang="ts">
  import JardinShell from '#lib/components/jardin/JardinShell.svelte';
  import AujourdhuiBento from '#lib/components/bento/AujourdhuiBento.svelte';
  import ReminderStrip from '#lib/components/bento/ReminderStrip.svelte';
  import CoparentActivity from '#lib/components/bento/CoparentActivity.svelte';
  import PageTitle from '#lib/components/PageTitle.svelte';
  import WelcomeDialog from '#lib/components/WelcomeDialog.svelte';
  import TipCard from '#lib/components/TipCard.svelte';
  import SectionHeader from '#lib/components/ui/SectionHeader.svelte';
  import { page } from '$app/state';
  import { toast } from 'svelte-sonner';
  import { celebrate, clearMilestoneQuery, pickMilestoneFromQuery } from '#lib/utils/milestones.js';
  import { TRACKED_CATEGORY_COUNT } from '#lib/utils/categories.js';
  import { localizedHref } from '#lib/utils/localized-href.js';
  import * as m from '#lib/paraglide/messages.js';
  import { Baby } from '@lucide/svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();
  const isObservation = (reminder: PageData['reminders'][number]) =>
    reminder.key.startsWith('observation-window:');
  const observationReminders = $derived(data.reminders.filter(isObservation));
  const routine = $derived(data.reminders.filter((r) => !isObservation(r)));

  // Initial state only : once the user closes the dialog (or any other form
  // action runs and re-fires `data`), we must NOT re-open the welcome modal.
  // Server-side dismissal flows through `data.showWelcomeDialog === false` on
  // the next full navigation and re-initializes us correctly. Capturing the
  // initial prop value into $state is exactly what we want here.
  // svelte-ignore state_referenced_locally
  let welcomeOpen = $state(data.showWelcomeDialog);

  $effect(() => {
    const milestone = pickMilestoneFromQuery(page.url.searchParams, TRACKED_CATEGORY_COUNT);
    if (!milestone) return;
    celebrate(toast, milestone);
    const url = new URL(page.url.href);
    clearMilestoneQuery(url);
    history.replaceState({}, '', url);
  });
</script>

<PageTitle
  title={m.chromeChildPageTitle({ page: m.chromeTabsAujourdhui(), name: data.child.name })}
/>

<JardinShell child={data.child} kids={data.children} ageMonths={data.ageMonths} now={data.now}>
  {#snippet observations()}
    <ReminderStrip reminders={observationReminders} />
  {/snippet}
  {#if form?.errorKey}
    <!-- ?/dismissReminder can fail(400) on a malformed key. Before this the
       page destructured only `data`, so the reminder simply stayed put with
       no explanation. -->
    <div class="mx-auto w-full max-w-2xl px-3 pt-3" role="alert">
      <TipCard tone="warn" title={m.errorsLogInvalidRequest()} />
    </div>
  {/if}

  {#if data.ageMonths < 4 && data.stats.foodsIntroduced === 0}
    <div class="mx-auto w-full max-w-2xl px-3 pt-3">
      <TipCard
        tone="info"
        icon={Baby}
        title={m.preDiversificationTitle()}
        body={m.preDiversificationBody()}
      >
        <a
          href={localizedHref('/guide')}
          class="inline-flex items-center font-medium underline underline-offset-2"
        >
          {m.preDiversificationCta()} →
        </a>
      </TipCard>
    </div>
  {/if}

  <AujourdhuiBento
    childId={String(data.child.id)}
    now={data.now}
    recent={data.recent}
    stats={data.stats}
    streak={data.streak.current}
    streakRecord={data.streak.record}
    reminders={routine}
    allergens={data.bentoAllergens ?? []}
  />

  {#if data.coparentActivity.length > 0}
    <section class="mx-auto w-full max-w-2xl px-3">
      <SectionHeader>{m.dashboardCoparentActivityTitle()}</SectionHeader>
      <CoparentActivity activity={data.coparentActivity} />
    </section>
  {/if}
</JardinShell>

<WelcomeDialog bind:open={welcomeOpen} childId={data.child.id} formAction="?/dismissReminder" />
