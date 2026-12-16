<script lang="ts">
  import PageHeading from '#lib/components/jardin/PageHeading.svelte';
  import Button from '#lib/components/ui/Button.svelte';
  import Callout from '#lib/components/ui/Callout.svelte';
  import Card from '#lib/components/ui/Card.svelte';
  import Badge from '#lib/components/ui/Badge.svelte';
  import AllergenInfoDialog from '#lib/components/AllergenInfoDialog.svelte';
  import SourceCitation from '#lib/components/SourceCitation.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import JsonLd from '#lib/components/JsonLd.svelte';
  import { articleJsonLd, breadcrumbJsonLd, SITE } from '#lib/seo.js';
  import { page } from '$app/state';
  import { ALLERGENS, getAllergenLabel, type AllergenId } from '#lib/utils/allergens.js';
  import { ALLERGEN_GUIDANCE } from '#lib/content/guidance.js';
  import * as m from '#lib/paraglide/messages.js';
  import { getLocale } from '#lib/paraglide/runtime.js';
  import { localizedHref } from '#lib/utils/localized-href.js';

  let openAllergenId = $state<AllergenId | null>(null);

  const siteUrl = SITE.defaultOrigin;

  const allergensItemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Les 12 allergènes suivis en diversification alimentaire',
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: ALLERGENS.length,
    itemListElement: ALLERGENS.map((a, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: getAllergenLabel(a.id),
      description: ALLERGEN_GUIDANCE[a.id].why
    }))
  };
</script>

<Seo
  title={m.allergensSeoTitle()}
  description={m.allergensSeoDescription()}
  path="/allergens"
  ogType="article"
  alternateLocales={['en']}
/>
<JsonLd
  data={articleJsonLd(siteUrl, {
    title: 'Les 12 allergènes suivis en diversification alimentaire bébé',
    description:
      "Repères et formes adaptées pour les 12 allergènes suivis, signes d'allergie à surveiller et conduite à tenir.",
    path: '/allergens',
    datePublished: '2025-01-01',
    dateModified: '2026-08-19'
  })}
/>
<JsonLd data={allergensItemList} />
<JsonLd
  data={breadcrumbJsonLd(siteUrl, [
    { name: 'Accueil', path: '/' },
    { name: 'Allergènes', path: '/allergens' }
  ])}
/>

<div class="mx-auto w-full px-4 max-w-4xl space-y-8 py-6 md:py-8">
  {#if page.url.pathname.startsWith('/en')}
    <Callout variant="warning">
      {m.commonFrOnlyBannerGuide()}
    </Callout>
  {/if}

  <section lang="fr" class="space-y-8">
  <PageHeading scene="family">
      <h1 class="min-w-0 text-2xl font-bold leading-tight md:text-3xl">Les 12 allergènes suivis</h1>
    </PageHeading>
    <p class="text-sm leading-relaxed text-ink-soft">
      Les recommandations actuelles sont claires : ne plus retarder l'introduction des allergènes
      une fois la diversification commencée entre 4 et 6 mois. L’effet préventif est surtout
      démontré pour l’œuf bien cuit et l’arachide.
    </p>


  <Card class="p-4 md:p-5">
    <p class="text-sm text-foreground/90">
      Dans l’étude <strong>LEAP</strong>, l’introduction précoce de l’arachide a réduit le risque
      jusqu’à 86 % dans un sous-groupe de nourrissons à haut risque. Dans <strong>EAT</strong>,
      l’analyse principale n’était pas significative ; un bénéfice a été observé chez les enfants
      ayant suivi le protocole.
    </p>
    <p class="mt-2 text-sm text-foreground/90">
      <strong>Cas particuliers.</strong> Le <strong>soja</strong> est tracé ici pour le suivi mais
      HCSP 2020 et ANSES déconseillent les produits à base de soja avant 3 ans (phyto-œstrogènes).
      Les <strong>crustacés, mollusques, céleri et moutarde</strong> figurent dans la liste pour
      la complétude (règlement UE 1169/2011), sans recommandation d'introduction précoce
      spécifique.
    </p>
    <div class="mt-3">
      <SourceCitation ids={['hcsp-2020', 'eaaci-2020', 'leap-2015', 'eat-2016', 'eu-1169-2011']} inline />
    </div>
  </Card>

  <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
    {#each ALLERGENS as a (a.id)}
      {@const g = ALLERGEN_GUIDANCE[a.id]}
      <button
        type="button"
        onclick={() => (openAllergenId = a.id)}
        class="rounded-lg border bg-card p-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <!-- Inside <section lang="fr">: a localized label declares its own
               lang. -->
          <span lang={getLocale()} class="font-medium">{getAllergenLabel(a.id)}</span>
          <Badge variant="default" class="max-w-full text-3xs">
            {g.timing}
          </Badge>
        </div>
        <p class="mt-1 line-clamp-2 text-xs text-muted-foreground">{g.why}</p>
      </button>
    {/each}
  </div>

  <Card padding="lg" class="text-center mt-8">
    <h2 class="text-sm font-semibold">Suivre l'introduction des allergènes</h2>
    <p class="mt-1 text-sm text-ink-soft">
      Diversif suit 12 allergènes du carnet et vous aide à ne pas retarder les allergènes courants
      une fois la diversification commencée.
    </p>
    <div class="mt-4 flex flex-wrap justify-center gap-3">
      <Button href={localizedHref('/signup')}>Créer un compte pour les suivre</Button>
      <Button href={localizedHref('/guide')} variant="outline">Lire le guide complet</Button>
    </div>
  </Card>
  </section>
</div>

<AllergenInfoDialog bind:allergenId={openAllergenId} />
