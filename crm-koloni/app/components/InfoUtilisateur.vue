<!--
  InfoUtilisateur : affiche dans le menu le nom et le rôle du membre connecté, avec un lien vers son profil.
  Le composant n'a aucune prop : il lit le membre avec useAuth().
-->
<template>
  <UButton
    variant="link"
    color="neutral"
    to="/profil"
    icon="i-lucide-user"
    class="px-2 text-sm font-medium"
    :ui="{ leadingIcon: 'sm:hidden' }"
  >
    <!-- Sur mobile, une icône remplace le nom, trop long pour l'en-tête ; un lecteur d'écran le lit toujours. -->
    <span class="sr-only sm:not-sr-only">
      {{ nomComplet }} <span class="text-muted">({{ libelleRole }})</span>
    </span>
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
