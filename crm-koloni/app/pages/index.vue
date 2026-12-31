<!--
  Accueil : la page annonce que le tableau de bord est en construction, et renvoie vers les opportunités.
  Accès : tout membre connecté.
-->
<template>
  <UContainer class="py-6">
    <!-- Ce message est provisoire : il laissera la place au tableau de bord. -->
    <UEmpty
      icon="i-lucide-construction"
      title="Dashboard en construction (WIP)"
      description="Cette page arrive bientôt. En attendant, retrouvez les missions dans les opportunités."
      :actions="[{ label: 'Voir les opportunités', icon: 'i-lucide-briefcase', to: '/opportunites' }]"
    />
  </UContainer>
</template>
