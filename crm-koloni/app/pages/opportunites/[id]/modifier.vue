<!--
  Modification d'une opportunité : le formulaire de création, prérempli avec la fiche.
  L'enregistrement remplace tous les champs du formulaire (PATCH /api/opportunites/[id]) ;
  le statut, les contacts, les notes et les positionnements se gèrent depuis la fiche.
-->
<template>
  <UContainer class="py-8 max-w-4xl">
    <div class="mb-4">
      <UButton
        label="Retour à la fiche"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        :to="`/opportunites/${id}`"
      />
    </div>

    <header class="mb-8">
      <h1 class="text-2xl font-bold text-highlighted">
        Modifier l'opportunité
      </h1>
      <p class="mt-1 text-sm text-muted">
        Corrigez les informations saisies ou complétez celles qui manquent.
      </p>
    </header>

    <FormulaireOpportunite
      :opportunite-id="id"
      :valeurs-initiales="valeursInitiales"
      :membres-actuels="membresActuels"
    />
  </UContainer>
</template>

<script setup lang="ts">
const route = useRoute()
const id = String(route.params.id)

// Fiche à modifier : la route de détail fournit aussi les codes bruts (ids et codes des listes de choix)
const { data: fiche } = await useFetch<OpportuniteDetail>(`/api/opportunites/${id}`)
if (!fiche.value) {
  throw createError({ statusCode: 404, statusMessage: 'Opportunité introuvable', fatal: true })
}
const d = fiche.value
// Sans le droit de modifier, retour à la fiche (le serveur refuse de toute façon)
if (!d.actionsAutorisees.modifier) await navigateTo(`/opportunites/${id}`)

const valeursInitiales: ChampsOpportunite = {
  titre: d.titre,
  source: d.codes.source as ChampsOpportunite['source'],
  typeMission: d.typeMission,
  niveauRecherche: d.codes.niveauRecherche as ChampsOpportunite['niveauRecherche'],
  apporteurId: d.codes.apporteurId ?? '',
  moteurId: d.codes.moteurId,
  clientFinal: d.clientFinal,
  clientFinalSecteur: d.clientFinalSecteur ?? '',
  clientFinalTaille: d.clientFinalTaille ?? '',
  tjmAnnonce: d.tjmAnnonce,
  tjmClient: d.tjmClient,
  dureeAnnonceeMois: d.dureeAnnonceeMois,
  charge: d.charge,
  timing: d.codes.timing as ChampsOpportunite['timing'],
  ville: d.ville ?? '',
  mode: d.codes.mode as ChampsOpportunite['mode'],
  temperature: d.codes.temperature as ChampsOpportunite['temperature'],
  modeCandidature: d.codes.modeCandidature as ChampsOpportunite['modeCandidature'],
  modeCandidaturePrecision: d.modeCandidaturePrecision ?? '',
  niveauDiffusion: d.codes.niveauDiffusion as ChampsOpportunite['niveauDiffusion'],
  lienAnnonceExterieure: d.lienAnnonceExterieure ?? '',
  dateSignal: d.dateSignal,
  technologies: d.technologies.map(t => t.nom),
  technologiePrincipale: d.technologies.find(t => t.principale)?.nom
}

// Apporteur et moteur actuels
const membresActuels = [
  { id: d.codes.apporteurId ?? '', nom: d.apporteur },
  ...(d.codes.moteurId && d.moteur ? [{ id: d.codes.moteurId, nom: d.moteur }] : [])
]
</script>
