<!--
  RappelIssuePreneur : signale une opportunité signée dont le preneur extérieur n'est pas encore « Retenu » (EF-20).
  Rien n'est affiché dans les autres cas. Le bouton « Passer à Retenu » dépend des droits du membre connecté.
  Props :
    opportunite : fiche de l'opportunité, dont on lit le statut, le preneur, les sollicitations et les droits.
  Événements :
    modifie : émis une fois l'issue enregistrée, pour que la page recharge la fiche.
-->
<template>
  <UAlert
    v-if="sollicitation"
    color="warning"
    variant="subtle"
    icon="i-lucide-triangle-alert"
    title="Issue de la sollicitation à mettre à jour"
    :description="`${sollicitation.prenom} ${sollicitation.nom} est le preneur de cette opportunité, mais l'issue de sa sollicitation est « ${sollicitation.libelleIssue ?? 'En cours'} ».`"
  >
    <template
      v-if="opportunite.actionsAutorisees.changerIssue"
      #actions
    >
      <UButton
        label="Passer à Retenu"
        icon="i-lucide-check"
        size="sm"
        color="warning"
        :loading="enregistrement"
        @click="passerARetenu"
      />
    </template>
  </UAlert>
</template>

<script lang="ts" setup>
const props = defineProps<{ opportunite: OpportuniteDetail }>()

const emit = defineEmits<{ modifie: [] }>()

const toast = useToast()

// Retrouve la sollicitation du preneur extérieur, si l'opportunité est signée et l'issue différente de « Retenu ».
const sollicitation = computed(() => {
  const { codes, sollicitations } = props.opportunite
  if (codes.statut !== 'signe') return undefined
  return sollicitations.find(s => s.profilId === codes.preneurProfilExterieurId && s.issue !== 'retenu')
})

// Montre l'attente sur le bouton pendant l'envoi.
const enregistrement = ref(false)

// Enregistre l'issue « Retenu », puis prévient la page, qui recharge la fiche.
async function passerARetenu() {
  if (!sollicitation.value) return
  enregistrement.value = true
  try {
    await $fetch(`/api/opportunites/${props.opportunite.id}/profils-exterieurs/${sollicitation.value.profilId}`, {
      method: 'PATCH',
      body: { issue: 'retenu' }
    })
    emit('modifie')
    toast.add({ title: 'Issue enregistrée', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Modification impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
