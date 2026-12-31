<!--
  FenetreAjoutContact : rattache un contact existant à une opportunité, dans une fenêtre UModal (EF-19).
  La recherche porte sur le nom, le poste et l'entreprise, sans les contacts déjà rattachés.
  Un lien permet de créer un contact, qui est rattaché dès sa création.
  Props :
    opportunite : fiche de l'opportunité, dont on lit l'identifiant et les contacts.
  v-model:open : fenêtre ouverte ou fermée.
  Événements :
    modifie : émis une fois le contact rattaché, pour que la page recharge la fiche.
-->
<template>
  <UModal
    v-model:open="ouverte"
    title="Ajouter un contact"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <UForm
        :id="idFormulaire"
        :state="form"
        :validate="valider"
        class="space-y-4"
        @submit="rattacher"
      >
        <UFormField
          label="Contact"
          name="contactId"
          required
        >
          <USelectMenu
            v-model="form.contactId"
            :items="contactsProposes"
            value-key="id"
            :filter-fields="['label', 'description']"
            placeholder="Rechercher un contact"
            :loading="chargement"
            class="w-full"
          />
        </UFormField>

        <p class="text-sm text-muted">
          Contact absent de la liste ?
          <ULink
            :to="`/contacts/nouveau?opportunite=${opportunite.id}`"
            class="font-medium"
          >
            Créer un nouveau contact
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
        label="Rattacher"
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

// Les contacts sont chargés à chaque ouverture, pour inclure ceux créés depuis l'affichage de la fiche.
const { data: contacts, pending: chargement, execute: chargerContacts } = useFetch<Contact[]>('/api/contacts', {
  default: () => [],
  immediate: false,
  server: false
})

// Propose les contacts pas encore rattachés ; la recherche porte aussi sur le poste et l'entreprise.
const contactsProposes = computed(() => {
  const rattaches = new Set(props.opportunite.contacts.map(c => c.id))
  return contacts.value
    .filter(c => !rattaches.has(c.id))
    .map(c => ({
      id: c.id,
      label: `${c.prenom} ${c.nom}`,
      description: [c.role, c.entreprise].filter(Boolean).join(' — ') || undefined
    }))
})

// Contient le contact choisi dans la liste.
const form = reactive<{ contactId?: string }>({ contactId: undefined })

// À chaque ouverture, le choix est vidé et la liste est rechargée.
watch(ouverte, (valeur) => {
  if (!valeur) return
  form.contactId = undefined
  chargerContacts()
})

// Vérifie qu'un contact est choisi avant l'envoi.
function valider(etat: typeof form): FormError[] {
  return etat.contactId ? [] : [{ name: 'contactId', message: 'Choisir un contact' }]
}

// Montre l'attente sur le bouton pendant l'envoi.
const enregistrement = ref(false)

// Rattache le contact choisi, puis prévient la page, qui recharge la fiche.
async function rattacher() {
  enregistrement.value = true
  try {
    await $fetch(`/api/opportunites/${props.opportunite.id}/contacts`, {
      method: 'POST',
      body: { contactId: form.contactId }
    })
    emit('modifie')
    ouverte.value = false
    toast.add({ title: 'Contact rattaché', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Rattachement impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
