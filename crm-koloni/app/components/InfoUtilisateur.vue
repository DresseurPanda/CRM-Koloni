<!--
  InfoUtilisateur : affiche dans le menu le nom et le rôle du membre connecté, avec un lien vers son profil.
  Le composant n'a aucune prop : il lit le membre avec useAuth().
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
// Lit le membre connecté et son rôle dans la session.
const { user, isAdmin } = useAuth()

// La session peut ne pas encore contenir d'utilisateur, d'où le texte de repli.
const nomComplet = computed(() => user.value ? `${user.value.prenom} ${user.value.nom}` : 'Utilisateur inconnu')

// Donne le rôle affiché entre parenthèses après le nom.
const libelleRole = computed(() => isAdmin.value ? 'Administrateur' : 'Membre')
</script>
