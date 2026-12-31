<!--
  Fiche d'un profil extérieur : ses informations, modifiables, puis ses sollicitations par opportunité (EF-20).
  Accès : tout membre connecté.
-->
<template>
  <UContainer class="py-8 max-w-2xl">
    <div class="mb-4">
      <UButton
        label="Retour aux consultants"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        to="/consultants"
      />
    </div>

    <template v-if="profil">
      <header class="mb-8">
        <h1 class="text-2xl font-bold text-highlighted">
          {{ profil.prenom }} {{ profil.nom }}
        </h1>
        <p class="mt-1 text-sm text-muted">
          Profil extérieur saisi par {{ profil.auteur }} le {{ formaterDate(profil.dateCreation) }}
        </p>
      </header>

      <div class="space-y-5">
        <!-- Après un enregistrement, la clé change : le formulaire est recréé avec les valeurs relues en base. -->
        <FormulaireProfilExterieur
          :key="version"
          :profil-id="profil.id"
          :valeurs-initiales="valeursInitiales"
          @enregistre="recharger"
        />

        <CarteTitree
          icon="i-lucide-send"
          title="Sollicitations"
        >
          <p
            v-if="profil.sollicitations.length === 0"
            class="text-sm text-muted"
          >
            Ce profil n'a encore été sollicité sur aucune opportunité.
          </p>

          <ul
            v-else
            class="divide-y divide-default"
          >
            <li
              v-for="sollicitation in profil.sollicitations"
              :key="sollicitation.opportuniteId"
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
            >
              <div class="min-w-0">
                <ULink
                  :to="`/opportunites/${sollicitation.opportuniteId}`"
                  class="font-medium text-highlighted"
                >
                  {{ sollicitation.titre }}
                </ULink>
                <p class="text-sm text-muted">
                  {{ sollicitation.statut }} · sollicité par {{ sollicitation.sollicitePar }}
                  le {{ formaterDate(sollicitation.date) }}
                </p>
              </div>
              <UBadge
                :label="sollicitation.libelleIssue ?? 'En cours'"
                :color="couleurIssue(sollicitation.issue)"
                variant="subtle"
                class="self-start sm:self-center shrink-0"
              />
            </li>
          </ul>
        </CarteTitree>
      </div>
    </template>

    <div
      v-else
      class="text-muted py-4"
    >
      Profil extérieur introuvable.
    </div>
  </UContainer>
</template>

<script setup lang="ts">
const route = useRoute()
// Lit l'identifiant du profil dans l'adresse.
const id = String(route.params.id)

// Charge la fiche, relue après chaque enregistrement.
const { data: profil, refresh } = await useFetch<ProfilExterieurDetail>(`/api/profils-exterieurs/${id}`)

// Les champs de texte absents de la fiche deviennent des textes vides, attendus par le formulaire.
const valeursInitiales = computed<ChampsProfilExterieur | undefined>(() => profil.value && {
  prenom: profil.value.prenom,
  nom: profil.value.nom,
  moyenContact: profil.value.moyenContact,
  lienLinkedin: profil.value.lienLinkedin ?? '',
  niveau: profil.value.niveau,
  experiencesCles: profil.value.experiencesCles ?? '',
  ville: profil.value.ville ?? '',
  disponibilite: profil.value.disponibilite ?? '',
  tjm: profil.value.tjm,
  technologies: profil.value.technologies
})

// Sert de clé au formulaire : la changer le recrée avec les valeurs relues.
const version = ref(0)

// Relit la fiche en base, puis change la clé du formulaire pour le recréer.
async function recharger() {
  await refresh()
  version.value++
}
</script>
