<!--
  InfoUtilisateur — nom et rôle de l'utilisateur connecté (affiché dans le menu)
  Aucune prop : l'utilisateur est lu via useAuth()
-->
<template>
  <UButton
    variant="link"
    color="neutral"
    to="/profil"
    class="px-2 text-sm font-medium"
  >
    {{ nomComplet }} <span class="text-muted">({{ libelleRole }})</span>
  </UButton>
</template>

<script lang="ts" setup>
const { user, isAdmin } = useAuth()

// Repli si la session ne contient pas encore d'utilisateur
const nomComplet = computed(() => user.value ? `${user.value.prenom} ${user.value.nom}` : 'Utilisateur inconnu')

const libelleRole = computed(() => isAdmin.value ? 'Administrateur' : 'Membre')
</script>
