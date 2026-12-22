<!--
  Fiche d'un profil extérieur : sa fiche technique, modifiable par tout membre, puis ses sollicitations
  (une par opportunité : qui l'a sollicité, quand, et avec quelle issue).
-->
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
        <!-- Après un enregistrement, la clé change : le formulaire est recréé avec les valeurs relues en base -->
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
const id = String(route.params.id)

const { data: profil, refresh } = await useFetch<ProfilExterieurDetail>(`/api/profils-exterieurs/${id}`)

// Valeurs du formulaire : les champs facultatifs absents de la fiche deviennent des textes vides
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

const version = ref(0)

async function recharger() {
  await refresh()
  version.value++
}

// Couleur de l'issue d'une sollicitation ; sans issue, elle est en cours
const COULEURS_ISSUE: Record<keyof typeof LIBELLES_ISSUE_SOLLICITATION, NuxtUiColor> = {
  presente: 'info',
  retenu: 'success',
  ecarte_client: 'error',
  indisponible: 'warning',
  sans_reponse_profil: 'warning',
  sans_retour_client: 'warning'
}

const couleurIssue = (issue?: keyof typeof LIBELLES_ISSUE_SOLLICITATION) => (issue ? COULEURS_ISSUE[issue] : 'neutral')
</script>
