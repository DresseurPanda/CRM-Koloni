<!--
  Racine de l'application : elle affiche le menu au-dessus de chaque page.
  La locale fr met en français les textes des composants Nuxt UI (« Aucun résultat »…).
-->
<template>
  <UApp :locale="fr">
    <MenuApplication />
    <NuxtPage />
  </UApp>
</template>

<script setup lang="ts">
import { fr } from '@nuxt/ui/locale'
</script>
