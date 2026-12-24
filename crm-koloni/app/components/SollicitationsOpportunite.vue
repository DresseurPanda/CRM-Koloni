<!--
  SollicitationsOpportunite — carte des profils extérieurs sollicités sur une opportunité
  Une ligne par profil : qui l'a sollicité, quand, et l'issue (modifiable selon les droits).
  Props :
    opportunite — fiche de l'opportunité (sollicitations et actions autorisées)
  Émet : modifie après une sollicitation ou un changement d'issue, pour que la page recharge la fiche
-->
<template>
  <CarteTitree
    icon="i-lucide-user-search"
    title="Profils extérieurs sollicités"
  >
    <template
      v-if="opportunite.actionsAutorisees.solliciterProfil"
      #actions
    >
      <UButton
        label="Solliciter"
        icon="i-lucide-plus"
        size="sm"
        color="neutral"
        variant="outline"
        @click="fenetreOuverte = true"
      />
    </template>

    <ul
      v-if="opportunite.sollicitations.length"
      class="divide-y divide-default"
    >
      <li
        v-for="sollicitation in opportunite.sollicitations"
        :key="sollicitation.profilId"
        class="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
      >
        <div>
          <ULink
            :to="`/profils-exterieurs/${sollicitation.profilId}`"
            class="font-medium"
          >
            {{ sollicitation.prenom }} {{ sollicitation.nom }}
          </ULink>
          <p class="text-sm text-muted">
            Sollicité par {{ sollicitation.sollicitePar }} le {{ formaterDate(sollicitation.date) }}
          </p>
        </div>
        <USelect
          v-if="opportunite.actionsAutorisees.changerIssue"
          :model-value="sollicitation.issue ?? EN_COURS"
          :items="issues"
          :color="couleurIssue(sollicitation.issue)"
          :highlight="sollicitation.issue !== undefined"
          :loading="profilEnCours === sollicitation.profilId"
          :disabled="profilEnCours !== undefined"
          :aria-label="`Issue de la sollicitation de ${sollicitation.prenom} ${sollicitation.nom}`"
          class="w-52"
          @update:model-value="changerIssue(sollicitation.profilId, $event)"
        />
        <UBadge
          v-else
          :label="sollicitation.libelleIssue ?? 'En cours'"
          :color="couleurIssue(sollicitation.issue)"
          variant="subtle"
        />
      </li>
    </ul>
    <p
      v-else
      class="text-sm text-muted"
    >
      Aucun profil extérieur sollicité.
    </p>

    <FenetreSollicitation
      v-model:open="fenetreOuverte"
      :opportunite="opportunite"
      @modifie="emit('modifie')"
    />
  </CarteTitree>
</template>

<script lang="ts" setup>
const props = defineProps<{ opportunite: OpportuniteDetail }>()

const emit = defineEmits<{ modifie: [] }>()

const toast = useToast()
const fenetreOuverte = ref(false)

// Une liste déroulante n'accepte pas de valeur vide : « En cours » a son propre code, envoyé en null
const EN_COURS = 'en_cours'
const issues = [{ label: 'En cours', value: EN_COURS }, ...optionsDe(LIBELLES_ISSUE_SOLLICITATION)]

// Profil dont l'issue est en cours d'enregistrement
const profilEnCours = ref<string>()

async function changerIssue(profilId: string, valeur: string) {
  profilEnCours.value = profilId
  try {
    await $fetch(`/api/opportunites/${props.opportunite.id}/profils-exterieurs/${profilId}`, {
      method: 'PATCH',
      body: { issue: valeur === EN_COURS ? null : valeur }
    })
    emit('modifie')
    toast.add({ title: 'Issue enregistrée', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Modification impossible', description: message, color: 'error' })
  } finally {
    profilEnCours.value = undefined
  }
}
</script>
