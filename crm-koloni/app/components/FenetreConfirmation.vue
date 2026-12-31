<!--
  FenetreConfirmation : demande de confirmer une action, dans une fenêtre UModal.
  Le composant ne lance pas l'action : il prévient la page, qui s'en charge.
  Props :
    title        : titre de la fenêtre, par exemple « Confirmer le retrait ».
    description  : question posée (facultatif).
    confirmLabel : texte du bouton de validation, « Confirmer » par défaut.
    color        : couleur du bouton de validation, 'error' par défaut car l'action est souvent à risque.
  v-model:open : fenêtre ouverte ou fermée.
  Événements :
    confirmer : émis au clic sur le bouton de validation, juste avant la fermeture.
-->
<template>
  <UModal
    v-model:open="ouverte"
    :title="title"
    :description="description"
    :ui="{ footer: 'justify-end' }"
  >
    <template #footer>
      <UButton
        label="Annuler"
        color="neutral"
        variant="outline"
        @click="ouverte = false"
      />
      <UButton
        :label="confirmLabel"
        :color="color"
        @click="confirmer"
      />
    </template>
  </UModal>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
  title: string
  description?: string
  confirmLabel?: string
  color?: NuxtUiColor
}>(), {
  description: undefined,
  confirmLabel: 'Confirmer',
  color: 'error'
})

const emit = defineEmits<{ confirmer: [] }>()

const ouverte = defineModel<boolean>('open', { default: false })

// Prévient la page que l'action est validée, puis ferme la fenêtre.
function confirmer() {
  emit('confirmer')
  ouverte.value = false
}
</script>
