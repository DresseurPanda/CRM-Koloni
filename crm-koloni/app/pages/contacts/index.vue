<!--
  Liste des contacts clients, avec une recherche et un filtre par entreprise (EF-19).
  Le filtre s'applique au clic sur « Valider » ; la recherche s'applique tout de suite.
  Accès : tout membre connecté.
-->
<template>
  <UContainer class="py-6">
    <CarteTitree
      icon="i-lucide-users"
      title="Contacts"
    >
      <div class="flex flex-col gap-4">
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <UInput
            v-model="recherche"
            icon="i-lucide-search"
            placeholder="Recherche"
            class="max-w-xl w-full"
          />

          <UButton
            label="Ajouter un contact"
            icon="i-lucide-user-plus"
            to="/contacts/nouveau"
            class="justify-center"
          />
        </div>

        <div class="flex flex-wrap items-end justify-between gap-3">
          <ListeDeroulanteLibellee
            v-model="entreprise"
            label="Entreprise"
            :items="entreprises"
            placeholder="Toutes"
          />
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
          :data="contactsFiltres"
          :columns="columns"
        >
          <template #details-cell="{ row }">
            <UButton
              label="Détails"
              trailing-icon="i-lucide-external-link"
              color="neutral"
              variant="outline"
              size="xs"
              :to="`/contacts/${row.original.id}`"
            />
          </template>
        </UTable>
      </div>
    </CarteTitree>
  </UContainer>
</template>

<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'

// Charge tous les contacts : la recherche et le filtre se font dans la page.
const { data: contacts } = await useFetch<Contact[]>('/api/contacts', { default: () => [] })

// Décrit les colonnes du tableau, de gauche à droite.
const columns: TableColumn<Contact>[] = [
  { id: 'nomComplet', header: 'Nom et Prénom', accessorFn: c => `${c.prenom} ${c.nom}` },
  { accessorKey: 'entreprise', header: 'Entreprise' },
  { accessorKey: 'role', header: 'Poste' },
  { id: 'details', header: 'Détails' }
]

// Retient le texte de la recherche, appliqué à chaque frappe.
const recherche = ref('')
// Contient l'entreprise choisie ; elle ne passe dans entrepriseAppliquee qu'au clic sur « Valider ».
const entreprise = ref<string>()
const entrepriseAppliquee = ref<string>()

// Liste les entreprises des contacts, triées et sans doublon, pour le filtre.
const entreprises = computed(() => [...new Set(contacts.value.map(c => c.entreprise).filter(Boolean) as string[])].sort())

// La recherche s'applique à chaque frappe, le filtre seulement après un clic sur « Valider ».
const contactsFiltres = computed(() => {
  const terme = recherche.value.trim().toLowerCase()
  return contacts.value.filter(c =>
    (!terme || [c.nom, c.prenom, c.entreprise, c.role].some(v => v?.toLowerCase().includes(terme)))
    && (!entrepriseAppliquee.value || c.entreprise === entrepriseAppliquee.value)
  )
})

// Applique le filtre choisi.
function valider() {
  entrepriseAppliquee.value = entreprise.value
}

// Vide la recherche et le filtre.
function reinitialiser() {
  recherche.value = ''
  entreprise.value = undefined
  valider()
}
</script>
