<!--
  Création d'une opportunité, qui démarre toujours au statut Signal (EF-04).
  Accès : tout membre connecté.
-->
<template>
  <UContainer class="py-8 max-w-4xl">
    <div class="mb-4">
      <UButton
        label="Retour aux opportunités"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        to="/opportunites"
      />
    </div>

    <header class="mb-8">
      <h1 class="text-2xl font-bold text-highlighted">
        Ajouter une opportunité
      </h1>
      <p class="mt-1 text-sm text-muted">
        Renseignez le besoin, les conditions de la mission et les modalités de candidature.
      </p>
    </header>

    <FormulaireOpportunite />
  </UContainer>
</template>
