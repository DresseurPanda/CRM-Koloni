<!--
  Liste des consultants : elle réunit les membres (internes) et les profils extérieurs (externes) (EF-21).
  Les filtres s'appliquent au clic sur « Valider » ; la recherche, les onglets et le tri s'appliquent tout de suite.
  Accès : tout membre connecté.
-->
<template>
  <UContainer class="py-6">
    <CarteTitree
      icon="i-lucide-user-search"
      title="Consultants"
    >
      <div class="flex flex-col gap-4">
        <UAlert
          v-if="error"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          title="La liste des consultants n’a pas pu être chargée."
          :description="error.message"
        />

        <div class="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <UInput
            v-model="recherche"
            icon="i-lucide-search"
            placeholder="Recherche"
            class="w-full max-w-xl"
          />

          <UButton
            label="Ajouter un profil extérieur"
            icon="i-lucide-user-plus"
            to="/profils-exterieurs/nouveau"
            class="justify-center"
          />
        </div>

        <div class="flex flex-wrap items-end justify-between gap-3">
          <div class="flex flex-wrap items-end gap-3">
            <ListeDeroulanteLibellee
              v-model="filtres.technologie"
              label="Technologies"
              :items="valeursUniques(c => c.technologies)"
              placeholder="Toutes"
            />
            <UFormField label="Disponibilité">
              <UInput
                v-model="filtres.disponibilite"
                placeholder="Ex. en mission, immédiate"
              />
            </UFormField>
            <ListeDeroulanteLibellee
              v-model="filtres.ville"
              label="Ville"
              :items="valeursUniques(c => [c.ville])"
              placeholder="Toutes"
            />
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

        <!-- Les onglets et le tri s'appliquent tout de suite, sans passer par « Valider ». -->
        <div class="flex flex-wrap items-end justify-between gap-3">
          <UTabs
            v-model="onglet"
            :items="onglets"
            :content="false"
            color="neutral"
            class="w-full sm:w-auto"
            :ui="{ trigger: 'max-sm:px-1.5 max-sm:gap-1', label: 'max-sm:overflow-visible' }"
          />
          <ListeDeroulanteLibellee
            v-model="tri"
            label="Trier par"
            :items="TRIS"
          />
        </div>

        <UTable
          :data="consultantsAffiches"
          :columns="columns"
          empty="Aucun consultant ne correspond à la recherche."
        >
          <!-- Un membre n'a pas de fiche à ouvrir : seul le nom d'un profil extérieur est un lien. -->
          <template #consultant-cell="{ row }">
            <div class="flex flex-wrap items-center gap-2">
              <ULink
                v-if="row.original.origine === 'exterieur'"
                :to="`/profils-exterieurs/${row.original.id}`"
                class="font-medium text-highlighted underline underline-offset-4 decoration-dotted hover:text-primary"
              >
                {{ row.original.prenom }} {{ row.original.nom }}
              </ULink>
              <span
                v-else
                class="font-medium text-highlighted"
              >{{ row.original.prenom }} {{ row.original.nom }}</span>
              <UBadge
                :label="ORIGINES[row.original.origine].libelle"
                :color="ORIGINES[row.original.origine].couleur"
                :icon="ORIGINES[row.original.origine].icone"
                variant="subtle"
                size="sm"
              />
            </div>
            <p
              v-if="row.original.ville"
              class="mt-1"
            >
              {{ row.original.ville }}
            </p>
            <!-- Sur mobile, les autres colonnes sont cachées : leurs informations passent sous le nom. -->
            <div class="mt-1 space-y-1 text-xs md:hidden">
              <p v-if="row.original.technologies.length">
                {{ row.original.technologies.join(', ') }}
              </p>
              <p v-if="disponibiliteAffichee(row.original)">
                {{ disponibiliteAffichee(row.original) }}
              </p>
              <p v-if="row.original.dateSollicitation">
                Sollicité le {{ formaterDate(row.original.dateSollicitation) }}
              </p>
              <p v-if="!row.original.actif">
                Inactif
              </p>
            </div>
          </template>

          <template #technologies-cell="{ row }">
            <div
              v-if="row.original.technologies.length"
              class="flex flex-wrap gap-1"
            >
              <UBadge
                v-for="technologie in row.original.technologies.slice(0, TECHNOLOGIES_VISIBLES)"
                :key="technologie"
                :label="technologie"
                color="neutral"
                variant="soft"
              />
              <UBadge
                v-if="row.original.technologies.length > TECHNOLOGIES_VISIBLES"
                :label="`+${row.original.technologies.length - TECHNOLOGIES_VISIBLES}`"
                :title="row.original.technologies.slice(TECHNOLOGIES_VISIBLES).join(', ')"
                color="neutral"
                variant="outline"
              />
            </div>
            <span v-else>—</span>
          </template>

          <template #actif-cell="{ row }">
            <UBadge
              :label="row.original.actif ? 'Actif' : 'Inactif'"
              :color="row.original.actif ? 'success' : 'neutral'"
              variant="subtle"
            />
          </template>
        </UTable>
      </div>
    </CarteTitree>
  </UContainer>
</template>

<script setup lang="ts">
import type { TableColumn, TabsItem } from '@nuxt/ui'
import { LIBELLES_DISPONIBILITE } from '#shared/types/utilisateur'

interface Filtres {
  technologie?: string
  disponibilite?: string
  ville?: string
}

// Le bleu et l'orange restent distincts pour les daltoniens, et ne se confondent pas avec le vert de « Actif ».
const ORIGINES = {
  membre: { libelle: 'Interne', couleur: 'info', icone: 'i-lucide-house' },
  exterieur: { libelle: 'Externe', couleur: 'warning', icone: 'i-lucide-globe' }
} as const

// Donne les choix de la liste déroulante du tri.
const TRIS = [
  { label: 'Nom', value: 'nom' },
  { label: 'Ville', value: 'ville' },
  { label: 'Dernière sollicitation', value: 'sollicitation' }
]

// Au-delà de ce nombre, les technologies sont résumées par « +N ».
const TECHNOLOGIES_VISIBLES = 3

// Charge les membres et les profils extérieurs, réunis dans une seule liste.
const { data: consultants, error } = await useFetch<ConsultantListe[]>('/api/consultants', { default: () => [] })

// Cache une colonne sur mobile, où son contenu est affiché sous le nom.
const GRAND_ECRAN = 'max-md:hidden'

// Avec whitespace-normal, les textes longs passent à la ligne au lieu d'élargir le tableau.
const columns: TableColumn<ConsultantListe>[] = [
  { id: 'consultant', header: 'Consultant', meta: { class: { td: 'whitespace-normal' } } },
  { id: 'technologies', header: 'Technologies', meta: { class: { th: GRAND_ECRAN, td: `whitespace-normal ${GRAND_ECRAN}` } } },
  {
    id: 'disponibilite',
    header: 'Disponibilité',
    accessorFn: c => disponibiliteAffichee(c) || '—',
    meta: { class: { th: GRAND_ECRAN, td: `whitespace-normal ${GRAND_ECRAN}` } }
  },
  {
    id: 'dateSollicitation',
    header: 'Sollicité le',
    accessorFn: c => formaterDate(c.dateSollicitation) || '—',
    meta: { class: { th: GRAND_ECRAN, td: GRAND_ECRAN } }
  },
  { id: 'actif', header: 'État', meta: { class: { th: GRAND_ECRAN, td: GRAND_ECRAN } } }
]

// Retient le texte de la recherche, appliqué à chaque frappe.
const recherche = ref('')
// Contient les filtres choisis ; ils ne passent dans filtresAppliques qu'au clic sur « Valider ».
const filtres = reactive<Filtres>({})
const filtresAppliques = ref<Filtres>({})
// Retient l'onglet ouvert : tous, internes ou externes.
const onglet = ref<string | number>('tous')
// Retient le tri choisi, par nom au départ.
const tri = ref('nom')

// Traduit le code de disponibilité d'un membre ; celle d'un profil extérieur est déjà un texte libre.
function disponibiliteAffichee(consultant: ConsultantListe) {
  if (!consultant.disponibilite) return ''
  if (consultant.origine === 'membre') {
    const libelle = Object.entries(LIBELLES_DISPONIBILITE)
      .find(([code]) => code === consultant.disponibilite)?.[1]
    return libelle ?? consultant.disponibilite
  }
  return consultant.disponibilite
}

// Liste les valeurs présentes chez les consultants, triées et sans doublon, pour un filtre.
function valeursUniques(get: (consultant: ConsultantListe) => (string | undefined)[]) {
  return [...new Set(consultants.value.flatMap(get).filter(Boolean) as string[])].sort()
}

// La recherche s'applique à chaque frappe, les filtres seulement après un clic sur « Valider ».
const consultantsFiltres = computed(() => {
  const terme = recherche.value.trim().toLowerCase()
  const { technologie, disponibilite, ville } = filtresAppliques.value
  return consultants.value.filter((consultant) => {
    const dispo = disponibiliteAffichee(consultant)
    const textes = [
      consultant.nom,
      consultant.prenom,
      ORIGINES[consultant.origine].libelle,
      ...consultant.technologies,
      dispo,
      consultant.ville ?? ''
    ]
    return (!terme || textes.some(v => v.toLowerCase().includes(terme)))
      && (!technologie || consultant.technologies.includes(technologie))
      && (!disponibilite || dispo.toLowerCase().includes(disponibilite.trim().toLowerCase()))
      && (!ville || consultant.ville === ville)
  })
})

// Le nombre affiché dans chaque onglet tient compte de la recherche et des filtres.
const onglets = computed<TabsItem[]>(() => {
  const nombre = (origine: ConsultantListe['origine']) => consultantsFiltres.value.filter(c => c.origine === origine).length
  return [
    { label: 'Tous', value: 'tous', badge: consultantsFiltres.value.length },
    { label: 'Internes', value: 'membre', badge: nombre('membre') },
    { label: 'Externes', value: 'exterieur', badge: nombre('exterieur') }
  ]
})

// Garde les consultants de l'onglet ouvert, dans l'ordre choisi ; les sollicitations récentes passent en premier.
const consultantsAffiches = computed(() => {
  const liste = consultantsFiltres.value.filter(c => onglet.value === 'tous' || c.origine === onglet.value)
  // La liste arrive déjà triée par nom ; à égalité, cet ordre est gardé.
  if (tri.value === 'ville') return liste.sort((a, b) => comparer(a.ville, b.ville))
  if (tri.value === 'sollicitation') return liste.sort((a, b) => comparer(a.dateSollicitation, b.dateSollicitation, -1))
  return liste
})

// Les valeurs absentes vont toujours à la fin, quel que soit le sens du tri.
function comparer(a: string | undefined, b: string | undefined, sens: 1 | -1 = 1) {
  if (!a || !b) return Number(!a) - Number(!b)
  return a.localeCompare(b, 'fr') * sens
}

// Applique les filtres choisis.
function valider() {
  filtresAppliques.value = { ...filtres }
}

// Remet la recherche, les filtres, l'onglet et le tri à leur valeur de départ.
function reinitialiser() {
  recherche.value = ''
  Object.assign(filtres, { technologie: undefined, disponibilite: undefined, ville: undefined })
  onglet.value = 'tous'
  tri.value = 'nom'
  valider()
}
</script>
