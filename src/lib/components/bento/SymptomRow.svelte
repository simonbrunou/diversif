<script lang="ts">
  import * as m from '#lib/paraglide/messages.js';
  import ConfirmModal from '#lib/components/ui/ConfirmModal.svelte';
  import { severityOf, symptomLabelText, type SymptomLabel } from '#lib/content/symptoms.js';
  import { cn } from '#lib/utils/cn.js';
  import { X } from '@lucide/svelte';

  let {
    id,
    label,
    observedAt,
    note,
    action
  }: {
    id: number;
    label: SymptomLabel;
    observedAt: string;
    note: string | null;
    action: string;
  } = $props();

  const severity = $derived(severityOf(label));
  let confirmOpen = $state(false);

</script>

<li
  aria-live={severity === 'severe' ? 'polite' : undefined}
  class={cn(
    'flex items-start gap-3 rounded-tile border px-3 py-2 shadow-soft',
    severity === 'neutral' && 'border-border bg-surface',
    severity === 'warn' && 'border-warning bg-tile-butter text-tile-butter-foreground',
    severity === 'severe' && 'border-reaction-reaction bg-reaction-reaction text-reaction-reaction-foreground'
  )}
>
  <span class="font-mono text-xs">{observedAt}</span>
  <span class="flex-1">
    <p class="text-sm font-bold">{symptomLabelText(label)}</p>
    {#if note}
      <p class="text-xs">{note}</p>
    {/if}
  </span>
  <button
    type="button"
    aria-label={m.reactionSymptomsDelete()}
    title={m.reactionSymptomsDelete()}
    onclick={() => (confirmOpen = true)}
    class="inline-flex tap-target items-center justify-center rounded-full text-current opacity-60 transition hover:opacity-100"
  >
    <X size={14} aria-hidden="true" />
  </button>
  <ConfirmModal
    bind:open={confirmOpen}
    title={m.reactionSymptomsDeleteConfirm()}
    action={`${action}?/deleteSymptom`}
    confirmLabel={m.reactionSymptomsDelete()}
    loadingLabel={m.reactionSymptomsDeleting()}
    destructive
    hiddenFields={{ symptomId: id }}
    failureMessage={m.errorsGenericFallback()}
  />
</li>
