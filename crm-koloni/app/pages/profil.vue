<!--
  Mon profil : le membre connecté y modifie ses informations, sa disponibilité (EF-22) et son mot de passe (EF-01).
  Une fenêtre lui demande de confirmer sa disponibilité si elle n'a jamais été déclarée ou date de plus de 30 jours.
  Accès : tout membre connecté, pour lui-même.
-->
<template>
  <UContainer class="py-6">
    <CarteTitree
      icon="i-lucide-user"
      title="Mon profil"
    >
      <UForm
        v-if="profil"
        :state="form"
        :validate="valider"
        class="flex max-w-2xl flex-col gap-4"
        @submit="enregistrerProfil"
      >
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UFormField
            label="Nom"
            name="nom"
            required
          >
            <UInput
              v-model="form.nom"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Prénom"
            name="prenom"
            required
          >
            <UInput
              v-model="form.prenom"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Mail"
            name="mail"
            required
          >
            <UInput
              v-model="form.mail"
              type="email"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Téléphone"
            name="telephone"
          >
            <UInput
              v-model="form.telephone"
              type="tel"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Ville"
            name="ville"
          >
            <UInput
              v-model="form.ville"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Lien LinkedIn"
            name="lienLinkedin"
          >
            <UInput
              v-model="form.lienLinkedin"
              type="url"
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UFormField
            label="Disponibilité"
            name="disponibilite"
            required
          >
            <USelect
              v-model="form.disponibilite"
              :items="DISPONIBILITES"
              class="w-full"
            />
          </UFormField>
          <UFormField
            v-if="DISPONIBILITES_DATEES.includes(form.disponibilite)"
            :label="form.disponibilite === 'en_mission' ? 'Date de fin de mission' : 'Date de disponibilité'"
            name="dateDisponibilite"
            required
          >
            <UInput
              v-model="form.dateDisponibilite"
              type="date"
              class="w-full"
            />
          </UFormField>
        </div>

        <UFormField
          label="Notes"
          name="notes"
        >
          <UTextarea
            v-model="form.notes"
            :rows="5"
            class="w-full"
          />
        </UFormField>

        <div>
          <UButton
            type="submit"
            label="Enregistrer"
            icon="i-lucide-save"
            :loading="enregistrement"
          />
        </div>
      </UForm>
    </CarteTitree>

    <!-- Le mot de passe a son propre formulaire : il s'enregistre à part du profil. -->
    <CarteTitree
      icon="i-lucide-key-round"
      title="Mot de passe"
      class="mt-6"
    >
      <FormulaireMotDePasse />
    </CarteTitree>

    <UModal
      v-model:open="fenetreDisponibilite"
      title="Confirmer votre disponibilité"
      description="Votre déclaration n’a jamais été enregistrée ou date de plus de 30 jours."
      :ui="{ footer: 'justify-end' }"
    >
      <template #body>
        <div class="flex flex-col gap-4">
          <URadioGroup
            v-model="form.disponibilite"
            legend="Disponibilité"
            :items="DISPONIBILITES_RADIO"
          />
          <UFormField
            v-if="DISPONIBILITES_DATEES.includes(form.disponibilite)"
            :label="form.disponibilite === 'en_mission' ? 'Date de fin de mission' : 'Date de disponibilité'"
          >
            <UInput
              v-model="form.dateDisponibilite"
              type="date"
              class="w-full"
            />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <UButton
          label="Plus tard"
          color="neutral"
          variant="outline"
          @click="fenetreDisponibilite = false"
        />
        <UButton
          label="Confirmer"
          :loading="enregistrement"
          @click="confirmerDisponibilite"
        />
      </template>
    </UModal>
  </UContainer>
</template>

<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import { DISPONIBILITES_DATEES, LIBELLES_DISPONIBILITE } from '#shared/types/utilisateur'
import type { Disponibilite, ProfilMembre } from '#shared/types/utilisateur'

// Donne les choix de la liste déroulante de la fiche.
const DISPONIBILITES = [
  { label: 'Inconnue', value: 'inconnu' },
  { label: 'En recherche', value: 'en_recherche' },
  { label: 'À l’écoute', value: 'a_l_ecoute' },
  { label: 'En mission', value: 'en_mission' }
]

// Donne les mêmes choix aux boutons radio de la fenêtre de confirmation.
const DISPONIBILITES_RADIO = Object.entries(LIBELLES_DISPONIBILITE).map(([value, label]) => ({
  label,
  value
}))

const toast = useToast()
// Relit la session après un changement de nom ou de mail.
const { refresh: rafraichirSession } = useAuth()
// Charge la fiche du membre connecté.
const { data: profil, refresh } = await useFetch<ProfilMembre>('/api/profil', {
  default: () => undefined
})

// Contient la saisie, partagée entre la fiche et la fenêtre de disponibilité.
const form = reactive({
  nom: '',
  prenom: '',
  mail: '',
  telephone: '',
  lienLinkedin: '',
  ville: '',
  disponibilite: 'inconnu' as Disponibilite,
  dateDisponibilite: '',
  notes: ''
})

// La fiche est recopiée dans le formulaire au chargement, puis après chaque enregistrement.
watch(profil, (valeur) => {
  if (!valeur) return
  form.nom = valeur.nom
  form.prenom = valeur.prenom
  form.mail = valeur.mail
  form.telephone = valeur.telephone ?? ''
  form.lienLinkedin = valeur.lienLinkedin ?? ''
  form.ville = valeur.ville ?? ''
  form.disponibilite = valeur.disponibilite
  form.dateDisponibilite = valeur.dateDisponibilite ?? ''
  form.notes = valeur.notes ?? ''
}, { immediate: true })

// La fenêtre s'ouvre si la disponibilité n'a jamais été déclarée, ou si elle date de plus de 30 jours.
const fenetreDisponibilite = ref(profil.value?.disponibiliteAConfirmer === true)
// Montre l'attente sur les boutons pendant l'envoi.
const enregistrement = ref(false)

// Vérifie les champs obligatoires, dont la date si le membre est en mission ou à l'écoute.
function valider(): FormError[] {
  const erreurs: FormError[] = []
  if (!form.nom.trim()) erreurs.push({ name: 'nom', message: 'Le nom est obligatoire' })
  if (!form.prenom.trim()) erreurs.push({ name: 'prenom', message: 'Le prénom est obligatoire' })
  if (!form.mail.trim()) erreurs.push({ name: 'mail', message: 'Le mail est obligatoire' })
  if (DISPONIBILITES_DATEES.includes(form.disponibilite) && !form.dateDisponibilite) {
    erreurs.push({ name: 'dateDisponibilite', message: 'La date est obligatoire' })
  }
  if (form.ville.trim() && form.ville.trim().length > 100) {
    erreurs.push({ name: 'ville', message: 'La ville est trop longue' })
  }
  return erreurs
}

// Enregistre toute la fiche ; un champ facultatif vidé est effacé en base de donnée.
async function enregistrerProfil() {
  enregistrement.value = true
  try {
    await $fetch('/api/profil', {
      method: 'PATCH',
      body: {
        nom: form.nom,
        prenom: form.prenom,
        mail: form.mail,
        telephone: form.telephone || null,
        lien_linkedin: form.lienLinkedin || null,
        ville: form.ville || null,
        disponibilite: form.disponibilite,
        date_disponibilite: DISPONIBILITES_DATEES.includes(form.disponibilite) ? form.dateDisponibilite : null,
        notes: form.notes || null
      }
    })
    // La session porte le nom affiché dans le menu : elle est donc rechargée aussi.
    await Promise.all([refresh(), rafraichirSession()])
    toast.add({ title: 'Profil enregistré', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Modification impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}

// Enregistre seulement la disponibilité, depuis la fenêtre de confirmation, puis ferme celle-ci.
async function confirmerDisponibilite() {
  if (DISPONIBILITES_DATEES.includes(form.disponibilite) && !form.dateDisponibilite) {
    toast.add({ title: 'Date obligatoire', color: 'error' })
    return
  }
  enregistrement.value = true
  try {
    await $fetch('/api/profil', {
      method: 'PATCH',
      body: {
        disponibilite: form.disponibilite,
        date_disponibilite: DISPONIBILITES_DATEES.includes(form.disponibilite)
          ? form.dateDisponibilite
          : null
      }
    })
    await refresh()
    fenetreDisponibilite.value = false
    toast.add({ title: 'Disponibilité confirmée', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Confirmation impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
