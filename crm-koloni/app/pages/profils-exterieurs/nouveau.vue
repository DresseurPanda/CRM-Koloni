<template>
  <UContainer class="py-8 max-w-2xl">
    <div class="mb-4">
      <UButton
        label="Retour aux profils extérieurs"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        to="/profils-exterieurs"
      />
    </div>

    <header class="mb-8">
      <h1 class="text-2xl font-bold text-highlighted">
        Ajouter un profil extérieur
      </h1>
      <p class="mt-1 text-sm text-muted">
        Enregistrez un profil contacté hors collectif sous forme de fiche structurée
      </p>
    </header>

    <FormulaireProfilExterieur />
  </UContainer>
</template>
