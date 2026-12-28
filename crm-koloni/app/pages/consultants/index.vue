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

        <UTable
          :data="consultantsFiltres"
          :columns="columns"
        >
          <template #details-cell="{ row }">
            <UButton
              v-if="row.original.origine === 'exterieur'"
              label="Détails"
              trailing-icon="i-lucide-external-link"
              color="neutral"
              variant="outline"
              size="xs"
              :to="`/profils-exterieurs/${row.original.id}`"
            />
            <span v-else class="text-muted">—</span>
          </template>
        </UTable>
      </div>
    </CarteTitree>
  </UContainer>
</template>

<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { LIBELLES_DISPONIBILITE } from '#shared/types/utilisateur'

interface Filtres {
  technologie?: string
  disponibilite?: string
  ville?: string
}

const { data: consultants, error } = await useFetch<ConsultantListe[]>('/api/consultants', { default: () => [] })

const columns = computed<TableColumn<ConsultantListe>[]>(() => [
  { id: 'nomComplet', header: 'Nom et prénom', accessorFn: c => `${c.prenom} ${c.nom}` },
  { id: 'origine', header: 'Type', accessorFn: c => c.origine === 'membre' ? 'Membre du collectif' : 'Profil extérieur' },
  { id: 'technologies', header: 'Technologies', accessorFn: c => c.technologies.join(', ') },
  { id: 'disponibilite', header: 'Disponibilité', accessorFn: c => disponibiliteAffichee(c) },
  { accessorKey: 'ville', header: 'Ville' },
  { id: 'dateSollicitation', header: 'Dernière sollicitation', accessorFn: c => formaterDate(c.dateSollicitation) },
  { id: 'actif', header: 'État', accessorFn: c => c.actif ? 'Actif' : 'Inactif' },
  { id: 'details', header: 'Détails' }
])

const recherche = ref('')
const filtres = reactive<Filtres>({})
const filtresAppliques = ref<Filtres>({})

function disponibiliteAffichee(consultant: ConsultantListe) {
  if (!consultant.disponibilite) return ''
  if (consultant.origine === 'membre') {
    const libelle = Object.entries(LIBELLES_DISPONIBILITE)
      .find(([code]) => code === consultant.disponibilite)?.[1]
    return libelle ?? consultant.disponibilite
  }
  return consultant.disponibilite
}

function valeursUniques(get: (consultant: ConsultantListe) => (string | undefined)[]) {
  return [...new Set(consultants.value.flatMap(get).filter(Boolean) as string[])].sort()
}

const consultantsFiltres = computed(() => {
  const terme = recherche.value.trim().toLowerCase()
  const { technologie, disponibilite, ville } = filtresAppliques.value
  return consultants.value.filter((consultant) => {
    const dispo = disponibiliteAffichee(consultant)
    return (!terme || [
      consultant.nom,
      consultant.prenom,
      consultant.origine === 'membre' ? 'membre du collectif' : 'profil extérieur',
      ...consultant.technologies,
      dispo,
      consultant.ville ?? ''
    ].some(v => v.toLowerCase().includes(terme)))
      && (!technologie || consultant.technologies.includes(technologie))
      && (!disponibilite || dispo.toLowerCase().includes(disponibilite.trim().toLowerCase()))
      && (!ville || consultant.ville === ville)
  })
})

function valider() {
  filtresAppliques.value = { ...filtres }
}

function reinitialiser() {
  recherche.value = ''
  Object.assign(filtres, { technologie: undefined, disponibilite: undefined, ville: undefined })
  valider()
}
</script>
