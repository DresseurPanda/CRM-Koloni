<!--
  FenetreSollicitation : enregistre la sollicitation d'un profil extérieur, dans une fenêtre UModal (EF-20).
  La recherche porte sur le nom, les technologies et la ville, sans les profils déjà sollicités.
  Un lien permet de créer un profil dans un nouvel onglet.
  Props :
    opportunite : fiche de l'opportunité, dont on lit l'identifiant et les sollicitations.
  v-model:open : fenêtre ouverte ou fermée.
  Événements :
    modifie : émis une fois la sollicitation enregistrée, pour que la page recharge la fiche.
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
        <!-- La liste est rechargée quand on la déroule : un profil créé dans un autre onglet y apparaît donc. -->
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
      <!-- Le pied de la fenêtre est hors du formulaire : l'attribut form relie le bouton à celui-ci. -->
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
// Relie le bouton du pied de la fenêtre au formulaire, placé dans le corps.
const idFormulaire = useId()

// Les profils sont chargés à chaque ouverture de la liste déroulante, et non avec la page.
const { data: profils, pending: chargement, execute: chargerProfils } = useFetch<ProfilExterieurListe[]>('/api/profils-exterieurs', {
  default: () => [],
  immediate: false,
  server: false
})

// Propose les profils pas encore sollicités ; la recherche porte aussi sur les technologies et la ville.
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

// Contient le profil choisi dans la liste.
const form = reactive<{ profilId?: string }>({ profilId: undefined })

// À chaque ouverture, le choix est vidé.
watch(ouverte, (valeur) => {
  if (valeur) form.profilId = undefined
})

// Vérifie qu'un profil est choisi avant l'envoi.
function valider(etat: typeof form): FormError[] {
  return etat.profilId ? [] : [{ name: 'profilId', message: 'Choisir un profil' }]
}

// Montre l'attente sur le bouton pendant l'envoi.
const enregistrement = ref(false)

// Enregistre la sollicitation, puis prévient la page, qui recharge la fiche.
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
