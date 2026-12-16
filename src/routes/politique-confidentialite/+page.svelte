<script lang="ts">
  import BackHeader from '#lib/components/ui/BackHeader.svelte';
  import Callout from '#lib/components/ui/Callout.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import SectionHeader from '#lib/components/ui/SectionHeader.svelte';
  import * as m from '#lib/paraglide/messages.js';
  import { page } from '$app/state';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  const legal = $derived(data.legal);
</script>

<Seo
  title="Politique de confidentialité · Diversif"
  description="Comment Diversif traite vos données personnelles : finalités, bases légales, durées de conservation, droits RGPD."
  path="/politique-confidentialite"
  noindex
/>

<div class="mx-auto max-w-3xl px-6 py-6 text-ink sm:px-10">
  <BackHeader fallback="/" />
  {#if page.url.pathname.startsWith('/en')}
    <Callout variant="warning">
      {m.commonFrOnlyBannerLegal()}
    </Callout>
  {/if}

  <section lang="fr" class="mt-8 space-y-3">
    <header class="space-y-2">
      <h1 class="font-display text-3xl font-bold tracking-tight">Politique de confidentialité</h1>
      <p class="text-sm leading-relaxed">Dernière mise à jour : 9 octobre 2026.</p>
    </header>

  <section class="mt-8 space-y-3">
    <SectionHeader as="h2">1. Responsable de traitement</SectionHeader>
    <p class="text-sm leading-relaxed">
      {legal.controllerName}, joignable à
      <a class="text-primary-strong underline" href={`mailto:${legal.controllerEmail}`}>{legal.controllerEmail}</a>.
      Adresse postale : {legal.controllerAddress}.
    </p>
  </section>

  <section class="mt-8 space-y-3">
    <SectionHeader as="h2">2. Finalités et bases légales</SectionHeader>
    <ul class="list-disc space-y-1 pl-5 text-sm leading-relaxed">
      <li>
        <span class="font-medium">Tenir un compte parent</span> (email, nom d'usage, mot de passe haché) :
        exécution du contrat (article 6.1.b RGPD).
      </li>
      <li>
        <span class="font-medium">Suivre la diversification alimentaire d'un enfant</span> (prénom et
        date de naissance de l'enfant, journal des aliments, observations de réactions, notes) :
        exécution du contrat. Ces données peuvent relever de l'article 9 RGPD (santé d'un mineur) ;
        elles sont traitées sur la base du <strong>consentement explicite</strong> du parent
        (article 9.2.a) recueilli à l'inscription.
      </li>
      <li>
        <span class="font-medium">Partager le suivi avec un co-parent</span> (invitations, appartenances) :
        exécution du contrat.
      </li>
      <li>
        <span class="font-medium">Sécurité du compte</span> (sessions, clés d'accès WebAuthn,
        défis WebAuthn éphémères) : intérêt légitime à protéger les comptes.
      </li>
      <li>
        <span class="font-medium">Mémoriser les conseils déjà fermés</span> (rappels et
        astuces que vous avez écartés sur la fiche d'un enfant) : intérêt légitime à
        ne pas ré-afficher un élément d'interface déjà fermé (article 6.1.f RGPD).
      </li>
    </ul>
  </section>

  <section class="mt-8 space-y-3">
    <SectionHeader as="h2">3. Catégories de données collectées</SectionHeader>
    <ul class="list-disc space-y-1 pl-5 text-sm leading-relaxed">
      <li>Compte parent : email, nom d'usage, mot de passe haché (Argon2id), horodatages d'acceptation des CGU et de la politique, horodatage de dernière connexion.</li>
      <li>Enfant : prénom et date de naissance.</li>
      <li>Journal d'aliments : aliment, date, observation (« RAS », « inconfort », « réaction »), notes libres.</li>
      <li>Symptômes observés : libellé (rougeur, urticaire, eczéma, vomissement, etc.), heure d'observation, note libre. Supprimés en cascade lors de la suppression du compte ou de l'enfant.</li>
      <li>Sessions et clés d'accès : identifiants opaques, métadonnées WebAuthn (type d'appareil, transports, compteur de signature).</li>
      <li>Invitations : code à durée limitée, identifiants du créateur et de l'utilisateur ayant accepté.</li>
      <li>Conseils écartés : identifiant du conseil fermé pour une fiche enfant, horodatage de fermeture.</li>
    </ul>
    <p class="text-sm leading-relaxed">
      Aucun cookie de mesure d'audience, aucune adresse IP et aucun User-Agent ne sont
      enregistrés dans la base applicative. Les données de supervision technique (erreurs,
      mesures de performance, journaux techniques, enregistrements de session déclenchés par une
      erreur et signalements volontaires de problème — voir section 4) transitent uniquement par
      le serveur de Diversif avant d'être relayées à notre sous-traitant technique, qui ne reçoit
      donc jamais l'adresse IP, le User-Agent ni les cookies du visiteur.
    </p>
  </section>

  <section class="mt-8 space-y-3">
    <SectionHeader as="h2">4. Destinataires et sous-traitants</SectionHeader>
    <p class="text-sm leading-relaxed">
      Les données applicatives (compte, enfants, journal, sessions) sont stockées dans une base
      SQLite hébergée par {legal.hostProvider}. Aucun tiers de mesure d'audience, de publicité,
      de suivi commercial, d'e-mail, de notification ou de CDN ne reçoit vos données. Les
      co-parents auxquels vous transmettez un code d'invitation accèdent au journal de l'enfant
      correspondant.
    </p>
    <p class="text-sm leading-relaxed">
      Un seul sous-traitant technique reçoit des données strictement limitées :
    </p>
    <ul class="list-disc space-y-1 pl-5 text-sm leading-relaxed">
      <li>
        <span class="font-medium">Sentry GmbH</span> (entité européenne de Functional Software,
        Inc., siège social à Berlin, Allemagne) : supervision technique de l'application. Le
        navigateur ne contacte jamais Sentry directement — toutes les données ci-dessous
        transitent par le serveur de Diversif (route <code>/monitoring</code>), qui les relaie
        sans jamais transmettre l'adresse IP, le User-Agent ni les cookies du visiteur. Les
        segments dynamiques d'URL, paramètres de requête, cookies, en-têtes, corps de requête et
        variables locales de la pile d'exécution sont systématiquement retirés avant l'envoi.
        <ul class="list-disc space-y-1 pl-5">
          <li>Erreurs serveur et navigateur, taguées d'un identifiant d'erreur opaque affiché sur la page d'erreur. Le message d'une erreur serveur n'est jamais transmis ; celui d'une erreur du navigateur l'est, après suppression des adresses e-mail, des chiffres, du chemin des adresses web (seuls le nom de domaine et les fichiers de l'application sont conservés) et des textes entre guillemets autres que les noms de propriétés ou de fonctions du code.</li>
          <li>Mesures de performance échantillonnées (chargement des pages, requêtes serveur, indicateurs Web Vitals), nommées par le modèle de route ; les éléments d'interface concernés ne sont décrits que par leur balise et leurs classes CSS, sans aucun libellé.</li>
          <li>Sessions de navigation anonymes (début, durée, fin normale ou interrompue par une erreur) pour mesurer la stabilité de chaque version.</li>
          <li>Journaux techniques opérationnels côté serveur uniquement (démarrage, migration et nettoyage de la base) — aucune donnée personnelle.</li>
          <li>Suivi de l'exécution de la tâche de nettoyage automatique (toutes les 6 heures) : début, fin, succès ou échec.</li>
          <li>Enregistrement de session dans le navigateur, déclenché uniquement par une erreur : la minute qui la précède et la suite de la visite (texte, champs de saisie et images masqués). Aucun enregistrement n'est transmis en l'absence d'erreur.</li>
          <li>Signalement volontaire de problème (page Profil et page d'erreur) : envoyé uniquement à votre initiative, ne doit contenir ni donnée de santé ni nom de personne. Le formulaire ne demande ni nom, ni adresse e-mail, ni capture d'écran : seuls votre message, la route de la page (anonymisée) et, depuis la page d'erreur, l'identifiant d'erreur sont transmis. Envoyer un signalement ne déclenche aucun enregistrement de session ; si une erreur en a déjà déclenché un, le signalement y est rattaché.</li>
        </ul>
        Base légale : intérêt légitime à détecter et corriger les pannes (article 6.1.f RGPD).
        Données hébergées en Union européenne (région Francfort). Durée de conservation : 90 jours
        maximum. Aucune donnée de supervision n'est stockée sur votre appareil. Lien :
        <a class="text-primary-strong underline" href="https://sentry.io/legal/dpa/" target="_blank" rel="noopener noreferrer">accord de traitement (DPA)</a>.
      </li>
    </ul>
  </section>

  <section class="mt-8 space-y-3">
    <SectionHeader as="h2">5. Durées de conservation</SectionHeader>
    <ul class="list-disc space-y-1 pl-5 text-sm leading-relaxed">
      <li>Compte et journaux : tant que le compte est actif. Un compte sans connexion depuis {legal.retentionInactiveDays} jours peut être identifié comme obsolète et supprimé manuellement par l'éditeur.</li>
      <li>Sessions : 30 jours ; renouvellement automatique en cas d'usage.</li>
      <li>Invitations : 7 jours (purgées automatiquement après expiration).</li>
      <li>Défis WebAuthn : 5 minutes (purgés automatiquement).</li>
      <li>Conseils écartés : conservés tant que la fiche enfant correspondante existe ; supprimés en cascade lors de la suppression de l'enfant ou du compte parent.</li>
      <li>Suppression du compte : effectuée immédiatement, sans délai, à la demande de l'utilisateur via la page « Mon compte ».</li>
    </ul>
  </section>

  <section class="mt-8 space-y-3">
    <SectionHeader as="h2">6. Vos droits</SectionHeader>
    <p class="text-sm leading-relaxed">
      Conformément aux articles 15 à 22 du RGPD, vous disposez des droits suivants : accès,
      rectification, effacement, limitation, opposition, portabilité, retrait du consentement.
    </p>
    <ul class="list-disc space-y-1 pl-5 text-sm leading-relaxed">
      <li><span class="font-medium">Accès et portabilité</span> : depuis « Mon compte », exportez vos données au format JSON.</li>
      <li><span class="font-medium">Rectification</span> : depuis « Mon compte » et la fiche de l'enfant.</li>
      <li><span class="font-medium">Effacement</span> : depuis « Mon compte », bouton « Supprimer mon compte ».</li>
      <li><span class="font-medium">Toute autre demande</span> : par e-mail à <a class="text-primary-strong underline" href={`mailto:${legal.controllerEmail}`}>{legal.controllerEmail}</a>.</li>
    </ul>
    <p class="text-sm leading-relaxed">
      Vous pouvez à tout moment introduire une réclamation auprès de la
      <a class="text-primary-strong underline" href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">CNIL</a>.
    </p>
  </section>

  <section class="mt-8 space-y-3">
    <SectionHeader as="h2">7. Mineurs</SectionHeader>
    <p class="text-sm leading-relaxed">
      Diversif est destiné à des parents et personnes responsables d'un enfant. La création d'un
      compte est réservée aux personnes de 15 ans ou plus (article 45 de la loi Informatique et
      Libertés). Les données concernant l'enfant sont traitées sous la responsabilité du parent
      titulaire du compte.
    </p>
  </section>

  <section class="mt-8 space-y-3">
    <SectionHeader as="h2">8. Sécurité</SectionHeader>
    <p class="text-sm leading-relaxed">
      Les mots de passe sont hachés avec Argon2id. Les communications sont chiffrées en HTTPS.
      L'application utilise des en-têtes de sécurité (CSP, HSTS, X-Frame-Options, Referrer-Policy,
      Permissions-Policy). Les clés d'accès WebAuthn sont prises en charge.
    </p>
  </section>

    <section class="mt-8 space-y-3">
      <SectionHeader as="h2">9. Transferts hors Union européenne</SectionHeader>
      <p class="text-sm leading-relaxed">
        Aucun transfert hors Union européenne n'est effectué tant que l'hébergement reste assuré
        par {legal.hostProvider}.
      </p>
    </section>
  </section>
</div>
