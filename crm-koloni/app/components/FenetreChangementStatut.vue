<!--
  FenetreChangementStatut — fenêtre (UModal) qui fait passer une opportunité à un autre statut
  Transitions libres (saut, retour en arrière, réouverture), avec les champs propres au statut choisi :
  raison de la perte pour Perdu, date de relance pour En pause. Signé et Perdu demandent aussi la date de clôture ; Signé
  clôture l'opportunité : preneur (membre positionné ou profil extérieur sollicité), TJM preneur et nombre de jours.
  Une opportunité rouverte garde ses champs de clôture, repréremplis à la signature suivante.
  Props :
    opportunite — fiche de l'opportunité (statut actuel, qualification, champs de clôture, preneurs possibles)
  v-model:open — fenêtre ouverte ou fermée ; « Annuler », Échap ou un clic à côté la ferment
  Émet : modifie une fois le statut enregistré, pour que la page recharge la fiche
-->
<template>
  <UModal
    v-model:open="ouverte"
    title="Changer le statut"
    :description="`Statut actuel : ${opportunite.statut}`"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <UForm
        :id="idFormulaire"
        :state="form"
        :validate="valider"
        class="space-y-4"
        @submit="enregistrer"
      >
        <UFormField
          label="Nouveau statut"
          name="statut"
          required
        >
          <USelect
            v-model="form.statut"
            :items="statutsProposes"
            placeholder="Sélectionner un statut"
            class="w-full"
          />
        </UFormField>

        <UFormField
          v-if="form.statut === 'perdu'"
          label="Raison de la perte"
          name="raisonPerte"
          required
        >
          <UTextarea
            v-model="form.raisonPerte"
            :rows="3"
            class="w-full"
          />
        </UFormField>

        <UFormField
          v-if="form.statut === 'en_pause'"
          label="Date de relance"
          name="dateRelance"
          required
        >
          <UInput
            v-model="form.dateRelance"
            type="date"
            class="w-full"
          />
        </UFormField>

        <!-- Signé : le preneur et les conditions réelles de la mission, exigés par la base -->
        <template v-if="form.statut === 'signe'">
          <UFormField
            label="Preneur"
            name="preneur"
            required
          >
            <USelectMenu
              v-model="form.preneur"
              :items="preneursProposes"
              value-key="value"
              placeholder="Sélectionner le preneur"
              class="w-full"
            />
          </UFormField>

          <!-- Simple avertissement : la clôture reste possible -->
          <UAlert
            v-if="preneurNonRetenu"
            color="warning"
            variant="subtle"
            icon="i-lucide-triangle-alert"
            :description="`L'issue de la sollicitation de ${preneurNonRetenu.prenom} ${preneurNonRetenu.nom} sur cette opportunité est « ${preneurNonRetenu.libelleIssue ?? 'En cours'} ». Pensez à la mettre à jour.`"
          />

          <UFormField
            label="TJM preneur (€)"
            name="tjmPreneur"
            required
          >
            <UInputNumber
              v-model="form.tjmPreneur"
              :min="0"
              :step="10"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Nombre de jours"
            name="nombreJours"
            required
          >
            <UInputNumber
              v-model="form.nombreJours"
              :min="1"
              :step="1"
              class="w-full"
            />
          </UFormField>
        </template>

        <!-- Clôture en Signé comme en Perdu : date du jour par défaut, modifiable -->
        <UFormField
          v-if="form.statut === 'signe' || form.statut === 'perdu'"
          label="Date de clôture"
          name="dateCloture"
          :required="form.statut === 'signe'"
        >
          <UInput
            v-model="form.dateCloture"
            type="date"
            class="w-full"
          />
        </UFormField>
      </UForm>
    </template>

    <template #footer>
      <UButton
        label="Annuler"
        color="neutral"
        variant="outline"
        @click="ouverte = false"
      />
      <!-- Bouton hors du formulaire (pied de la fenêtre) : relié à lui par l'attribut form -->
      <UButton
        type="submit"
        :form="idFormulaire"
        label="Enregistrer"
        :loading="enregistrement"
      />
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { FormError, SelectMenuItem } from '@nuxt/ui'

type CodeStatut = keyof typeof LIBELLES_STATUT

const props = defineProps<{ opportunite: OpportuniteDetail }>()

const emit = defineEmits<{ modifie: [] }>()

const ouverte = defineModel<boolean>('open', { default: false })

const toast = useToast()
const idFormulaire = useId()

// Seuls statuts qu'une opportunité non qualifiée peut prendre (même règle que la route)
const STATUTS_SANS_QUALIFICATION: CodeStatut[] = ['signal', 'perdu', 'en_pause']

// Tous les statuts sauf l'actuel
const statutsProposes = computed(() => {
  const qualifiee = Boolean(props.opportunite.qualifieePar)
  return optionsDe(LIBELLES_STATUT)
    .filter(option => option.value !== props.opportunite.codes.statut)
    .filter(option => qualifiee || STATUTS_SANS_QUALIFICATION.includes(option.value))
})

// Preneurs possibles (calculés par la route de détail) : membres positionnés et profils extérieurs sollicités.
// La valeur d'une ligne est « membre:12 » ou « exterieur:3 », pour savoir de quelle liste elle vient.
const preneursProposes = computed<SelectMenuItem[][]>(() => {
  const { membres, profilsExterieurs } = props.opportunite.preneursPossibles
  return [
    [
      { type: 'label', label: 'Membres positionnés' },
      ...membres.map(m => ({ value: `membre:${m.id}`, label: m.libelle }))
    ],
    [
      { type: 'label', label: 'Profils extérieurs sollicités' },
      ...profilsExterieurs.map(p => ({ value: `exterieur:${p.id}`, label: p.libelle }))
    ]
  ]
})

// Saisie de la fenêtre : statut choisi (code en base), puis les champs propres à Perdu, En pause et Signé
const form = reactive<{
  statut?: CodeStatut
  raisonPerte: string
  dateRelance: string
  preneur?: string
  tjmPreneur?: number
  nombreJours?: number
  dateCloture: string
}>({
  statut: undefined,
  raisonPerte: '',
  dateRelance: '',
  preneur: undefined,
  tjmPreneur: undefined,
  nombreJours: undefined,
  dateCloture: ''
})

// Sollicitation du profil extérieur choisi comme preneur, si son issue n'est pas « Retenu »
const preneurNonRetenu = computed(() =>
  props.opportunite.sollicitations.find(s => form.preneur === `exterieur:${s.profilId}` && s.issue !== 'retenu')
)

// Formulaire vidé à chaque ouverture, pour ne pas reprendre la saisie d'une fois précédente
watch(ouverte, (valeur) => {
  if (valeur) {
    Object.assign(form, {
      statut: undefined, raisonPerte: '', dateRelance: '',
      preneur: undefined, tjmPreneur: undefined, nombreJours: undefined, dateCloture: ''
    })
  }
})

// Signé ou Perdu choisi : date de clôture du jour (ou celle de la fiche) et, pour Signé, les champs de clôture
// déjà enregistrés (opportunité rouverte). La saisie en cours n'est jamais écrasée.
watch(() => form.statut, (statut) => {
  if (statut !== 'signe' && statut !== 'perdu') return
  const aujourdhui = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  form.dateCloture ||= props.opportunite.dateCloture ?? aujourdhui
  if (statut !== 'signe') return
  const { preneurMembreId, preneurProfilExterieurId } = props.opportunite.codes
  // Ancien preneur repris seulement s'il fait encore partie des preneurs possibles (pas désisté entre-temps)
  const { membres, profilsExterieurs } = props.opportunite.preneursPossibles
  const preneurPrecedent = membres.some(m => m.id === preneurMembreId)
    ? `membre:${preneurMembreId}`
    : profilsExterieurs.some(p => p.id === preneurProfilExterieurId)
      ? `exterieur:${preneurProfilExterieurId}`
      : undefined
  form.preneur ??= preneurPrecedent
  form.tjmPreneur ??= props.opportunite.tjmPreneur
  form.nombreJours ??= props.opportunite.nombreJours
})

// Erreurs affichées sous les champs concernés, avant tout envoi
function valider(etat: typeof form): FormError[] {
  const erreurs: FormError[] = []
  if (!etat.statut) erreurs.push({ name: 'statut', message: 'Choisir un statut' })
  if (etat.statut === 'perdu' && !etat.raisonPerte.trim()) {
    erreurs.push({ name: 'raisonPerte', message: 'La raison de la perte est obligatoire' })
  }
  if (etat.statut === 'en_pause' && !etat.dateRelance) {
    erreurs.push({ name: 'dateRelance', message: 'La date de relance est obligatoire' })
  }
  if (etat.statut === 'signe') {
    if (!etat.preneur) erreurs.push({ name: 'preneur', message: 'Choisir le preneur' })
    if (!etat.tjmPreneur) erreurs.push({ name: 'tjmPreneur', message: 'Le TJM preneur est obligatoire' })
    if (!etat.nombreJours || !Number.isInteger(etat.nombreJours)) {
      erreurs.push({ name: 'nombreJours', message: 'Indiquer un nombre de jours entier' })
    }
    if (!etat.dateCloture) erreurs.push({ name: 'dateCloture', message: 'La date de clôture est obligatoire' })
  }
  return erreurs
}

const enregistrement = ref(false)

// Preneur au format de la route : un seul des deux identifiants
function identifiantPreneur() {
  const [type, id] = (form.preneur ?? '').split(':')
  return type === 'membre' ? { preneurMembreId: id } : { preneurProfilExterieurId: id }
}

// N'envoie que les champs propres au statut choisi ; la page recharge la fiche (badge, champs, fil)
async function enregistrer() {
  enregistrement.value = true
  try {
    await $fetch(`/api/opportunites/${props.opportunite.id}/statut`, {
      method: 'PATCH',
      body: {
        statut: form.statut,
        ...(form.statut === 'perdu' ? { raisonPerte: form.raisonPerte.trim(), dateCloture: form.dateCloture || undefined } : {}),
        ...(form.statut === 'en_pause' ? { dateRelance: form.dateRelance } : {}),
        ...(form.statut === 'signe'
          ? { ...identifiantPreneur(), tjmPreneur: form.tjmPreneur, nombreJours: form.nombreJours, dateCloture: form.dateCloture }
          : {})
      }
    })
    emit('modifie')
    ouverte.value = false
    toast.add({ title: 'Statut modifié', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Changement de statut impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
