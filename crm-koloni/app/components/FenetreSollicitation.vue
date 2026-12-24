<!--
  FenetreSollicitation — fenêtre (UModal) qui enregistre la sollicitation d'un profil extérieur
  Recherche parmi les profils extérieurs (nom, technologies ou ville), sans ceux déjà sollicités
  sur l'opportunité, et lien vers la création d'un profil.
  Props :
    opportunite — fiche de l'opportunité (identifiant et sollicitations)
  v-model:open — fenêtre ouverte ou fermée ; « Annuler », Échap ou un clic à côté la ferment
  Émet : modifie une fois la sollicitation enregistrée, pour que la page recharge la fiche
-->
<template>
  <UModal
    v-model:open="ouverte"
    title="Solliciter un profil extérieur"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <UForm
        :id="idFormulaire"
        :state="form"
        :validate="valider"
        class="space-y-4"
        @submit="solliciter"
      >
        <!-- Liste rechargée quand on la déroule : un profil créé dans un autre onglet y apparaît -->
        <UFormField
          label="Profil extérieur"
          name="profilId"
          required
        >
          <USelectMenu
            v-model="form.profilId"
            :items="profilsProposes"
            value-key="id"
            :filter-fields="['label', 'description']"
            placeholder="Rechercher un profil"
            :loading="chargement"
            class="w-full"
            @update:open="$event && chargerProfils()"
          />
        </UFormField>

        <p class="text-sm text-muted">
          Profil absent de la liste ?
          <ULink
            to="/profils-exterieurs/nouveau"
            target="_blank"
            class="font-medium"
          >
            Créer un nouveau profil (nouvel onglet)
          </ULink>
        </p>
      </UForm>
    </template>

    <template #footer>
      <UButton
        label="Annuler"
        color="neutral"
        variant="outline"
        @click="ouverte = false"
      />
      <!-- Bouton hors du formulaire (pied de la fenêtre) : relié à lui par l'attribut form -->
      <UButton
        type="submit"
        :form="idFormulaire"
        label="Solliciter"
        :loading="enregistrement"
      />
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { FormError } from '@nuxt/ui'

const props = defineProps<{ opportunite: OpportuniteDetail }>()

const emit = defineEmits<{ modifie: [] }>()

const ouverte = defineModel<boolean>('open', { default: false })

const toast = useToast()
const idFormulaire = useId()

const { data: profils, pending: chargement, execute: chargerProfils } = useFetch<ProfilExterieurListe[]>('/api/profils-exterieurs', {
  default: () => [],
  immediate: false,
  server: false
})

// Profils pas encore sollicités : nom en libellé, technologies et ville en description (cherchées aussi)
const profilsProposes = computed(() => {
  const sollicites = new Set(props.opportunite.sollicitations.map(s => s.profilId))
  return profils.value
    .filter(p => !sollicites.has(p.id))
    .map(p => ({
      id: p.id,
      label: `${p.prenom} ${p.nom}`,
      description: [p.technologies.join(', '), p.ville].filter(Boolean).join(' — ') || undefined
    }))
})

const form = reactive<{ profilId?: string }>({ profilId: undefined })

// À chaque ouverture : choix vidé
watch(ouverte, (valeur) => {
  if (valeur) form.profilId = undefined
})

function valider(etat: typeof form): FormError[] {
  return etat.profilId ? [] : [{ name: 'profilId', message: 'Choisir un profil' }]
}

const enregistrement = ref(false)

async function solliciter() {
  enregistrement.value = true
  try {
    await $fetch(`/api/opportunites/${props.opportunite.id}/profils-exterieurs`, {
      method: 'POST',
      body: { profilId: form.profilId }
    })
    emit('modifie')
    ouverte.value = false
    toast.add({ title: 'Sollicitation enregistrée', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Sollicitation impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
