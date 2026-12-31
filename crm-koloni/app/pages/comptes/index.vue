<!--
  Gestion des comptes : la page permet de changer le rôle d'un membre et d'activer ou désactiver son compte (EF-02).
  On y réinitialise aussi le mot de passe d'un membre, par exemple après un oubli.
  Un administrateur ne peut pas y modifier son propre compte.
  Accès : administrateur.
-->
<template>
  <UContainer class="py-6">
    <CarteTitree
      icon="i-lucide-shield"
      :title="titre"
    >
      <div class="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 mb-6">
        <UFormField
          label="Compte"
          class="max-w-xl w-full"
        >
          <USelect
            v-model="idSelectionne"
            :items="comptesDisponibles"
            placeholder="Choisir un compte"
            class="w-full"
          />
        </UFormField>

        <UButton
          label="Ajouter un membre"
          icon="i-lucide-user-plus"
          to="/comptes/nouveau"
          class="justify-center"
        />
      </div>

      <div class="flex max-w-xl flex-col gap-6">
        <template v-if="compteSelectionne">
          <UAlert
            v-if="estMonCompte"
            color="info"
            variant="subtle"
            icon="i-lucide-info"
            title="Vous ne pouvez pas modifier votre propre compte."
          />
          <URadioGroup
            v-model="role"
            legend="Rôle"
            :items="rolesDisponibles"
            :disabled="estMonCompte"
          />
          <URadioGroup
            v-model="actif"
            legend="État du compte"
            :items="etatsDisponibles"
            :disabled="estMonCompte"
          />
          <div>
            <UButton
              label="Enregistrer"
              icon="i-lucide-save"
              :loading="enregistrement"
              :disabled="estMonCompte"
              @click="enregistrer"
            />
          </div>
        </template>
      </div>
    </CarteTitree>

    <!-- La clé recrée le formulaire à chaque changement de compte, pour ne pas y garder l'ancienne saisie. -->
    <CarteTitree
      v-if="compteSelectionne && !estMonCompte"
      icon="i-lucide-key-round"
      title="Réinitialiser le mot de passe"
      class="mt-6"
    >
      <FormulaireMotDePasse
        :key="compteSelectionne.id"
        :compte-id="compteSelectionne.id"
      />
    </CarteTitree>
  </UContainer>
</template>

<script setup lang="ts">
import { Role } from '#shared/types/utilisateur'

interface Compte {
  id: string
  nom: string
  prenom: string
  mail: string
  role: Role
  actif: boolean
}

// Ces deux listes donnent les choix des boutons radio.
const rolesDisponibles = [
  { label: 'Administrateur', value: Role.admin },
  { label: 'Membre', value: Role.membre }
]

const etatsDisponibles = [
  { label: 'Activer', value: true },
  { label: 'Désactiver', value: false }
]

const toast = useToast()
// L'administrateur connecté est comparé au compte choisi : il ne peut pas modifier le sien.
const { user } = useAuth()
// Charge tous les comptes, actifs ou non.
const { data: comptes, refresh } = await useFetch<Compte[]>('/api/comptes', { default: () => [] })

// Propose tous les comptes, en signalant ceux qui sont désactivés.
const comptesDisponibles = computed(() => comptes.value.map(c => ({
  label: `${c.prenom} ${c.nom} (${c.mail})${c.actif ? '' : ' : désactivé'}`,
  value: c.id
})))

// Retient l'identifiant du compte choisi dans la liste déroulante.
const idSelectionne = ref<string>()
// Retrouve le compte choisi dans la liste.
const compteSelectionne = computed(() => comptes.value.find(c => c.id === idSelectionne.value))
// Indique si le compte choisi est celui de l'administrateur connecté.
const estMonCompte = computed(() => compteSelectionne.value?.id === user.value?.id)
// Ajoute au titre de la carte le nom du compte choisi.
const titre = computed(() => compteSelectionne.value
  ? `Paramètres du compte : ${compteSelectionne.value.prenom} ${compteSelectionne.value.nom.charAt(0)}.`
  : 'Paramètres du compte')

// Contient le rôle coché, enregistré seulement au clic sur « Enregistrer ».
const role = ref<Role>(Role.membre)
// Désactiver un compte ne le supprime jamais : les traces du membre sont conservées.
const actif = ref(true)
// Montre l'attente sur le bouton pendant l'envoi.
const enregistrement = ref(false)

// Le rôle et l'état du compte choisi sont recopiés dans le formulaire.
watch(compteSelectionne, (compte) => {
  if (!compte) return
  role.value = compte.role
  actif.value = compte.actif
}, { immediate: true })

// Enregistre le rôle et l'état du compte, puis recharge la liste.
async function enregistrer() {
  if (!compteSelectionne.value) return
  enregistrement.value = true
  try {
    // Sans « as string », TypeScript confond l'URL avec /api/comptes/compteurs, qui n'accepte que GET.
    await $fetch(`/api/comptes/${compteSelectionne.value.id}` as string, {
      method: 'PATCH',
      body: { role: role.value, actif: actif.value }
    })
    await refresh()
    toast.add({ title: 'Compte mis à jour', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Modification impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
