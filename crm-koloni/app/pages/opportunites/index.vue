<!--
  Liste des opportunités, de la plus récente à la plus ancienne, avec recherche, filtres et pagination (EF-06).
  Les filtres s'appliquent au clic sur « Valider » ; la recherche s'applique tout de suite.
  Accès : tout membre connecté.
-->
<template>
  <UContainer class="py-6">
    <CarteTitree
      icon="i-lucide-briefcase"
      title="Opportunités"
    >
      <div class="flex flex-col gap-4">
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <UInput
            v-model="recherche"
            icon="i-lucide-search"
            placeholder="Recherche"
            class="max-w-xl"
          />
          <UButton
            label="Ajouter une opportunité"
            icon="material-symbols-light:docs-add-on"
            to="/opportunites/nouveau"
            class="justify-center"
          />
        </div>

        <div
          class="flex flex-wrap gap-2"
          role="group"
          aria-label="Vues dédiées des opportunités"
        >
          <UButton
            v-for="vue in VUES"
            :key="vue.cle"
            :label="vue.label"
            :color="vueActive === vue.cle ? 'primary' : 'neutral'"
            :variant="vueActive === vue.cle ? 'solid' : 'outline'"
            @click="changerVue(vue.cle)"
          />
        </div>

        <div class="flex flex-wrap items-end justify-between gap-3">
          <div class="flex flex-wrap items-end gap-3">
            <ListeDeroulanteLibellee
              v-for="filtre in FILTRES"
              :key="filtre.cle"
              v-model="filtres[filtre.cle]"
              :label="filtre.label"
              :items="valeursUniques(filtre.valeurs)"
              placeholder="Tous"
            />
            <UFormField label="Date du signal">
              <UInput
                v-model="filtres.dateSignal"
                type="date"
              />
            </UFormField>
          </div>
          <div class="flex gap-2">
            <UButton
              label="Réinitialiser"
              color="neutral"
              variant="outline"
              @click="reinitialiser"
            />
            <UButton
              label="Valider"
              @click="valider"
            />
          </div>
        </div>

        <TableauOpportunites
          :opportunites="opportunitesPage"
          :get-badges="getOpportuniteBadges"
          :titre-to="o => `/opportunites/${o.id}`"
        />

        <BarrePagination
          v-model:page="page"
          :total="opportunitesFiltrees.length"
          :items-per-page="ITEMS_PAR_PAGE"
        />
      </div>
    </CarteTitree>
  </UContainer>
</template>

<script setup lang="ts">
// Fixe le nombre d'opportunités affichées par page.
const ITEMS_PAR_PAGE = 20
const VUES = [
  { cle: 'toutes', label: 'Toutes' },
  { cle: 'signe', label: 'Signées' },
  { cle: 'perdu', label: 'Perdues' },
  { cle: 'relance', label: 'Relance à effectuer' }
] as const
type VueOpportunites = typeof VUES[number]['cle']

// « valeurs » renvoie une liste, pour accepter un champ à plusieurs valeurs comme les technologies.
const FILTRES = [
  { cle: 'clientFinal', label: 'Client', valeurs: (o: Opportunite) => [o.clientFinal] },
  { cle: 'ville', label: 'Ville', valeurs: (o: Opportunite) => [o.ville] },
  { cle: 'apporteur', label: 'Apporteur', valeurs: (o: Opportunite) => [o.apporteur] },
  { cle: 'statut', label: 'Statut', valeurs: (o: Opportunite) => [o.statut] },
  { cle: 'technologie', label: 'Technologie', valeurs: (o: Opportunite) => o.technologies ?? [] },
  { cle: 'familleTechnologie', label: 'Famille de technologies', valeurs: (o: Opportunite) => o.famillesTechnologies ?? [] },
  { cle: 'mode', label: 'Mode', valeurs: (o: Opportunite) => [o.mode] },
  { cle: 'societeContact', label: 'Société du contact', valeurs: (o: Opportunite) => o.societesContacts ?? [] }
] as const

type Filtres = Partial<Record<typeof FILTRES[number]['cle'] | 'dateSignal', string>>

// Charge toutes les opportunités, de la plus récente à la plus ancienne.
const vueActive = ref<VueOpportunites>('toutes')
const { data: opportunites } = await useFetch<Opportunite[]>('/api/opportunites', {
  query: computed(() => vueActive.value === 'toutes' ? {} : { vue: vueActive.value }),
  default: () => []
})

// Construit les pastilles de chaque ligne du tableau.
const { getOpportuniteBadges } = useOpportuniteBadges(opportunites)

// Retient le texte de la recherche, appliqué à chaque frappe.
const recherche = ref('')
// Retient la page affichée, à partir de 1.
const page = ref(1)

// Contient les filtres choisis ; ils ne passent dans filtresAppliques qu'au clic sur « Valider ».
const filtres = reactive<Filtres>({})
const filtresAppliques = ref<Filtres>({})

// Liste les valeurs présentes dans les opportunités, sans doublon, pour un filtre.
// Le tri se fait en minuscules : sinon « dbt » serait placé après « Talend ».
function valeursUniques(get: (o: Opportunite) => (string | undefined)[]) {
  return [...new Set(opportunites.value.flatMap(get).filter(Boolean) as string[])]
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), 'fr'))
}

// La recherche s'applique à chaque frappe, les filtres seulement après un clic sur « Valider ».
const opportunitesFiltrees = computed(() => {
  const terme = recherche.value.trim().toLowerCase()
  const actifs = filtresAppliques.value
  return opportunites.value.filter(o =>
    (!terme || [o.titre, o.clientFinal, o.apporteur].some(v => v?.toLowerCase().includes(terme)))
    && FILTRES.every(f => !actifs[f.cle] || (f.valeurs(o) as (string | undefined)[]).includes(actifs[f.cle]))
    && (!actifs.dateSignal || o.dateSignal === actifs.dateSignal)
  )
})

// Garde seulement les opportunités de la page affichée.
const opportunitesPage = computed(() =>
  opportunitesFiltrees.value.slice((page.value - 1) * ITEMS_PAR_PAGE, page.value * ITEMS_PAR_PAGE)
)

// Applique les filtres choisis et revient à la première page.
function valider() {
  filtresAppliques.value = { ...filtres }
  page.value = 1
}

// Change de vue et repart de la première page avec les filtres réinitialisés.
function changerVue(vue: VueOpportunites) {
  vueActive.value = vue
  reinitialiser()
}

// Vide la recherche et tous les filtres.
function reinitialiser() {
  for (const cle of Object.keys(filtres) as (keyof Filtres)[]) filtres[cle] = undefined
  recherche.value = ''
  valider()
}
</script>
