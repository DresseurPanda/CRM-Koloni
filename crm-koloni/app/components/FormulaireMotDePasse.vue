<!--
  FormulaireMotDePasse : change son propre mot de passe (EF-01), ou réinitialise celui d'un autre membre (EF-02).
  Le mot de passe actuel n'est demandé que pour son propre compte.
  Props :
    compteId : compte à réinitialiser, pour un administrateur ; absent, le membre change le sien (facultatif).
-->
<template>
  <UForm
    :state="form"
    :validate="valider"
    class="flex max-w-md flex-col gap-4"
    @submit="enregistrer"
  >
    <UFormField
      v-if="!compteId"
      label="Mot de passe actuel"
      name="actuel"
      required
    >
      <UInput
        v-model="form.actuel"
        type="password"
        autocomplete="current-password"
        class="w-full"
      />
    </UFormField>
    <UFormField
      :label="compteId ? 'Mot de passe temporaire' : 'Nouveau mot de passe'"
      name="nouveau"
      :help="`${LONGUEUR_MINIMALE} caractères au moins.`"
      required
    >
      <UInput
        v-model="form.nouveau"
        type="password"
        autocomplete="new-password"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Confirmer le mot de passe"
      name="confirmation"
      required
    >
      <UInput
        v-model="form.confirmation"
        type="password"
        autocomplete="new-password"
        class="w-full"
      />
    </UFormField>
    <div>
      <UButton
        type="submit"
        :label="compteId ? 'Réinitialiser le mot de passe' : 'Changer le mot de passe'"
        icon="i-lucide-key-round"
        :loading="enregistrement"
      />
    </div>
  </UForm>
</template>

<script lang="ts" setup>
import type { FormError } from '@nuxt/ui'

const props = defineProps<{ compteId?: string }>()

const toast = useToast()

// Les routes appliquent la même règle (motDePasse, dans server/utils/membre.ts).
const LONGUEUR_MINIMALE = 8

// Contient la saisie ; « actuel » reste vide pour une réinitialisation par un administrateur.
const form = reactive({ actuel: '', nouveau: '', confirmation: '' })
// Montre l'attente sur le bouton pendant l'envoi.
const enregistrement = ref(false)

// Vérifie la saisie avant l'envoi, et affiche chaque erreur sous son champ.
function valider(etat: typeof form): FormError[] {
  const erreurs: FormError[] = []
  if (!props.compteId && !etat.actuel) {
    erreurs.push({ name: 'actuel', message: 'Le mot de passe actuel est obligatoire' })
  }
  if (etat.nouveau.length < LONGUEUR_MINIMALE) {
    erreurs.push({ name: 'nouveau', message: `Le mot de passe doit avoir au moins ${LONGUEUR_MINIMALE} caractères` })
  }
  if (etat.confirmation !== etat.nouveau) {
    erreurs.push({ name: 'confirmation', message: 'Les deux mots de passe sont différents' })
  }
  return erreurs
}

// Enregistre le nouveau mot de passe, puis vide le formulaire.
async function enregistrer() {
  enregistrement.value = true
  try {
    if (props.compteId) {
      await $fetch(`/api/comptes/${props.compteId}/mot-de-passe`, {
        method: 'PATCH',
        body: { password: form.nouveau }
      })
    } else {
      await $fetch('/api/profil/mot-de-passe', {
        method: 'PATCH',
        body: { actuel: form.actuel, nouveau: form.nouveau }
      })
    }
    Object.assign(form, { actuel: '', nouveau: '', confirmation: '' })
    toast.add({ title: 'Mot de passe modifié', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Modification impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
