<!--
  Racine de l'application : elle affiche le menu au-dessus de chaque page.
  La locale fr met en français les textes des composants Nuxt UI (« Aucun résultat »…).
-->
<template>
  <UApp
    :locale="fr"
    :toaster="MESSAGES"
  >
    <MenuApplication />
    <NuxtPage />
  </UApp>
</template>

<script setup lang="ts">
import { fr } from '@nuxt/ui/locale'

// Les messages s'affichent en haut, sous le menu : en bas, ils couvraient les boutons des formulaires.
const MESSAGES = { position: 'top-center', ui: { viewport: 'top-18' } } as const
</script>
