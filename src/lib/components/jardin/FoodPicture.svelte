<script lang="ts">
  import { getCategoryIcon } from '#lib/utils/categories.js';
  import type { RecentEntry } from '#lib/types.js';

  let { entry }: { entry: RecentEntry } = $props();
  const name = $derived(entry.foodName);
  const Icon = $derived(getCategoryIcon(entry.category));
</script>

<span class="picture flex shrink-0 items-center justify-center rounded-full" aria-hidden="true">
  <svg viewBox="0 0 100 100" class="size-full" fill="none" stroke-linecap="round">
    {#if name === 'Poire'}
      <path d="M56 34Q54 15 68 8" stroke="#674631" stroke-width="6" />
      <path d="M56 25Q32 29 29 7Q48 5 56 25" fill="#287744" />
      <path
        d="M56 23C36 19 39 36 21 51C-6 79 42 104 69 88C91 74 75 54 74 43Q75 26 56 23"
        fill="#b9cf45"
      />
      <path d="M40 43Q23 70 42 81T76 79C58 110 -2 79 21 52Z" fill="#90b536" />
      <path d="M58 34Q64 34 64 44" stroke="#f7ef93" stroke-width="6" />
      <path d="M49 73h1M60 66h1M59 79h1" stroke="#81622b" stroke-width="3" />
    {:else if name === 'Carotte'}
      <path d="M59 39C43 12 65 3 66 24C77 -3 91 8 77 25C98 13 103 38 59 39" fill="#28835b" />
      <path d="M9 90C8 80 28 28 47 23Q59 21 72 38Q82 51 64 61Q25 90 9 90" fill="#ff8734" />
      <path d="M9 90Q54 64 72 39Q79 55 59 66Q30 86 9 90" fill="#eb6127" />
      <path d="M35 35l10 8M52 68l-7 -7M21 59l7 6" stroke="#d95320" stroke-width="4" />
      <path d="M48 30l6 2" stroke="#ffbf62" stroke-width="4" />
    {:else if name === 'Avocat'}
      <path d="M38 28Q57 -5 76 16Q89 27 87 69C83 107 12 99 10 69Q8 52 38 28" fill="#206248" />
      <path d="M38 23Q65 -3 76 26C80 45 76 67 65 78C45 96 10 82 10 63Q8 50 38 23" fill="#9cc344" />
      <path d="M45 25Q66 9 69 34Q70 84 32 77Q2 68 45 25" fill="#e1e878" />
      <circle cx="42" cy="57" r="16" fill="#a14d29" /><path
        d="M32 55q1 -6 8 -7"
        stroke="#d68c4c"
        stroke-width="4"
      />
    {:else if name === 'Brocoli'}
      <path d="M50 46L26 84L46 94L57 62L79 56L75 42L53 51L47 28L38 34Z" fill="#86b845" />
      <path
        d="M25 51C-4 49 9 14 29 21C39 -4 73 4 72 24C99 13 103 59 77 55C72 73 48 62 47 50Q36 66 25 51"
        fill="#278154"
      />
      <path
        d="M25 26Q14 31 18 39M42 20Q49 12 57 19M74 34Q84 31 85 41"
        stroke="#62ab60"
        stroke-width="6"
      />
    {:else if name === 'Banane'}
      <path d="M8 62Q64 83 75 12L84 15L81 26Q98 99 22 81L6 69Z" fill="#ffcb39" />
      <path d="M10 69Q68 89 81 27Q76 86 15 75" fill="#ec9820" />
      <path d="M10 66l-2 5M77 13l6 2" stroke="#684631" stroke-width="6" />
    {:else if name === 'Pomme'}
      <path d="M49 36Q48 15 37 10" stroke="#633829" stroke-width="6" />
      <path d="M50 26Q50 3 79 6Q73 25 50 26" fill="#2c9060" />
      <path d="M49 30C2 7 -2 75 33 91Q41 95 50 90C90 105 116 6 49 30" fill="#f4533f" />
      <path d="M24 50Q25 41 34 40" stroke="#ffab84" stroke-width="6" />
    {:else if name === 'Fraise'}
      <path d="M45 92C29 92 5 44 14 30C30 4 95 24 88 50Q76 85 45 92" fill="#f34e42" />
      <path
        d="M56 22Q29 5 29 13L39 26L21 34L47 35Q43 60 59 38L76 46L70 29L83 15L63 21Q54 -5 56 22"
        fill="#288059"
      />
      <path
        d="M26 48v2M39 59v2M56 56v2M48 75v2M70 52v2M63 68v2"
        stroke="#ffe096"
        stroke-width="4"
      />
    {:else if name === 'Œuf entier (bien cuit)'}
      <path d="M29 27Q55 -13 76 19Q100 66 65 88C27 108 -13 72 29 27" fill="#e4b085" />
      <ellipse
        cx="46"
        cy="47"
        rx="33"
        ry="43"
        transform="rotate(32 46 47)"
        fill="#fffdf3"
        stroke="#ead9b9"
        stroke-width="2"
      />
      <circle cx="41" cy="55" r="20" fill="#ffae24" />
    {:else}
      <Icon x={18} y={18} size={64} />
    {/if}
  </svg>
</span>

<style>
  .picture {
    width: 3rem;
    height: 3rem;
    padding: 0.375rem;
    background: var(--garden-panel);
  }
  @media (min-width: 64rem) {
    .picture {
      width: 3.5rem;
      height: 3.5rem;
      padding: 0.5rem;
    }
  }
</style>
