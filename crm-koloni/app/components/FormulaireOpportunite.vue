<!--
  FormulaireOpportunite : crée une opportunité, ou remplace tous les champs d'une opportunité existante (EF-04, EF-10).
  Une entreprise ou une technologie inconnue est créée à l'enregistrement, puis une fenêtre propose de la compléter.
  Props :
    opportuniteId    : opportunité à modifier ; sans lui, le formulaire crée une opportunité (facultatif).
    valeursInitiales : valeurs de la fiche à modifier (facultatif).
    membresActuels   : apporteur et moteur actuels, proposés même s'ils ne sont plus actifs (facultatif).
-->
<template>
  <UAlert
    v-if="erreurOptions"
    color="error"
    variant="subtle"
    icon="i-lucide-circle-alert"
    title="Impossible de charger les listes de choix"
    description="Vérifiez la connexion à la base de données et rechargez la page."
    class="mb-5"
  />

  <UForm
    :state="form"
    class="space-y-5"
    @submit="enregistrer"
  >
    <!-- Cette carte décrit l'opportunité : d'où elle vient, quand et pour qui. -->
    <CarteTitree
      icon="i-lucide-briefcase"
      title="Source et besoin"
    >
      <section :class="CLASSE_GRILLE">
        <UFormField
          label="Titre"
          name="titre"
          required
          class="md:col-span-2"
        >
          <UInput
            v-model="form.titre"
            placeholder="Ex. Migration de données"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Source du besoin"
          name="source"
        >
          <USelect
            v-model="form.source"
            :items="sources"
            placeholder="Sélectionner une source"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Date du signal"
          name="dateSignal"
          required
        >
          <UInput
            v-model="form.dateSignal"
            type="date"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Type de mission"
          name="typeMission"
        >
          <UInputMenu
            v-model="form.typeMission"
            v-model:search-term="recherches.typeMission"
            :items="typesMission"
            :create-item="creationProposee(recherches.typeMission, typesMission)"
            placeholder="Sélectionner ou saisir un type"
            class="w-full"
            @create="creerTypeMission"
          />
        </UFormField>

        <UFormField
          label="Niveau recherché"
          name="niveauRecherche"
        >
          <USelect
            v-model="form.niveauRecherche"
            :items="niveaux"
            placeholder="Sélectionner un niveau"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Température"
          name="temperature"
        >
          <USelect
            v-model="form.temperature"
            :items="temperatures"
            placeholder="Sélectionner une température"
            class="w-full"
          />
        </UFormField>

        <!-- Une entreprise inconnue de la base est créée à l'enregistrement : l'aide du champ le signale. -->
        <UFormField
          label="Client final"
          name="clientFinal"
          :help="clientFinalNouveau ? 'Nouvelle entreprise : elle sera ajoutée aux entreprises clientes.' : undefined"
        >
          <UInputMenu
            v-model="form.clientFinal"
            v-model:search-term="recherches.clientFinal"
            :items="entreprises"
            :create-item="creationProposee(recherches.clientFinal, entreprises)"
            placeholder="Rechercher ou saisir une entreprise"
            class="w-full"
            @create="creerClientFinal"
          />
        </UFormField>

        <!-- La base refuse un client final accompagné d'un secteur ou d'une taille : ces champs le remplacent. -->
        <template v-if="!form.clientFinal">
          <UFormField
            label="Secteur du client"
            name="clientFinalSecteur"
          >
            <UInput
              v-model="form.clientFinalSecteur"
              placeholder="Ex. Banque, industrie"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Taille du client"
            name="clientFinalTaille"
          >
            <UInput
              v-model="form.clientFinalTaille"
              placeholder="Ex. PME, grand compte"
              class="w-full"
            />
          </UFormField>
          <!-- Cette aide vaut pour les deux champs : elle reprend le style des aides de UFormField. -->
          <p class="md:col-span-2 -mt-2 text-sm text-muted">
            {{ AIDE_CLIENT_INCONNU }}
          </p>
        </template>

        <UFormField
          label="Apporteur"
          name="apporteurId"
          required
        >
          <USelectMenu
            v-model="form.apporteurId"
            :items="membres"
            value-key="id"
            label-key="label"
            placeholder="Sélectionner un apporteur"
            :loading="chargementOptions"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Moteur"
          name="moteurId"
        >
          <USelectMenu
            v-model="form.moteurId"
            :items="membres"
            value-key="id"
            label-key="label"
            placeholder="Sélectionner un moteur"
            :loading="chargementOptions"
            clear
            class="w-full"
          />
        </UFormField>
      </section>
    </CarteTitree>

    <!-- Cette carte décrit la mission : technologies, rémunération, durée, lieu et urgence. -->
    <CarteTitree
      icon="i-lucide-list-checks"
      title="Conditions de la mission"
    >
      <section :class="CLASSE_GRILLE">
        <UFormField
          label="Technologies"
          name="technologies"
          class="md:col-span-2"
        >
          <UInputMenu
            v-model="form.technologies"
            v-model:search-term="recherches.technologies"
            :items="technologiesDisponibles"
            multiple
            :create-item="creationProposee(recherches.technologies, technologiesDisponibles)"
            placeholder="Rechercher, choisir ou ajouter des technologies"
            class="w-full"
            @create="creerTechnologie"
          />
        </UFormField>

        <!-- La liste reste grisée tant qu'aucune technologie n'est choisie : l'aide du champ l'explique. -->
        <UFormField
          label="Technologie principale"
          name="technologiePrincipale"
          :help="form.technologies.length === 0 ? 'Choisissez d\'abord des technologies.' : undefined"
        >
          <USelect
            v-model="form.technologiePrincipale"
            :items="form.technologies"
            placeholder="Sélectionner la technologie principale"
            :disabled="form.technologies.length === 0"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Timing"
          name="timing"
        >
          <USelect
            v-model="form.timing"
            :items="timings"
            placeholder="Sélectionner un timing"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="TJM annoncé (€)"
          name="tjmAnnonce"
        >
          <UInputNumber
            v-model="form.tjmAnnonce"
            :min="0"
            :step="10"
            placeholder="Ex. 550"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="TJM client (€)"
          name="tjmClient"
        >
          <UInputNumber
            v-model="form.tjmClient"
            :min="0"
            :step="10"
            placeholder="Ex. 700"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Durée annoncée (mois)"
          name="dureeAnnonceeMois"
        >
          <UInputNumber
            v-model="form.dureeAnnonceeMois"
            :min="0.5"
            :step="0.5"
            placeholder="Ex. 6"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Charge"
          name="charge"
        >
          <USelect
            v-model="form.charge"
            :items="charges"
            placeholder="Sélectionner une charge"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Ville"
          name="ville"
        >
          <UInput
            v-model="form.ville"
            placeholder="Ex. Paris"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Mode de travail"
          name="mode"
        >
          <USelect
            v-model="form.mode"
            :items="modes"
            placeholder="Sélectionner un mode"
            class="w-full"
          />
        </UFormField>
      </section>
    </CarteTitree>

    <!-- Cette carte dit comment candidater et jusqu'où partager l'opportunité. -->
    <CarteTitree
      icon="i-lucide-send"
      title="Candidature et diffusion"
    >
      <section :class="CLASSE_GRILLE">
        <UFormField
          label="Mode de candidature"
          name="modeCandidature"
        >
          <USelect
            v-model="form.modeCandidature"
            :items="modesCandidature"
            placeholder="Sélectionner un mode de candidature"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Précision du mode de candidature"
          name="modeCandidaturePrecision"
        >
          <UInput
            v-model="form.modeCandidaturePrecision"
            placeholder="Nom, mail ou canal de contact"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Niveau de diffusion"
          name="niveauDiffusion"
          class="md:col-span-2"
        >
          <URadioGroup
            v-model="form.niveauDiffusion"
            :items="niveauxDiffusion"
            orientation="vertical"
          />
        </UFormField>

        <!-- Une opportunité en interne strict ne s'ouvre jamais à l'extérieur : elle n'a pas de lien d'annonce. -->
        <UFormField
          v-if="form.niveauDiffusion !== 'interne_strict'"
          label="Lien de l'annonce extérieure"
          name="lienAnnonceExterieure"
          class="md:col-span-2"
        >
          <UInput
            v-model="form.lienAnnonceExterieure"
            type="url"
            placeholder="https://…"
            class="w-full"
          />
        </UFormField>
      </section>
    </CarteTitree>

    <footer class="flex items-center justify-end gap-3 pt-4">
      <UButton
        :to="opportuniteId ? `/opportunites/${opportuniteId}` : '/opportunites'"
        color="neutral"
        variant="ghost"
      >
        Annuler
      </UButton>
      <UButton
        type="submit"
        :loading="enregistrement"
        icon="i-lucide-check"
      >
        {{ opportuniteId ? 'Enregistrer les modifications' : 'Créer l\'opportunité' }}
      </UButton>
    </footer>
  </UForm>

  <!-- Les liens s'ouvrent dans un nouvel onglet, pour pouvoir compléter tous les éléments créés. -->
  <UModal
    v-model:open="completionOuverte"
    title="Informations à compléter"
    :description="`L'opportunité est ${opportuniteId ? 'modifiée' : 'créée'}. Ces éléments viennent d'être ajoutés : complétez-les sur leur page.`"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <ul class="space-y-2">
        <li
          v-for="lien in liensACompleter"
          :key="lien.to"
        >
          <ULink
            :to="lien.to"
            target="_blank"
            class="inline-flex items-center gap-1.5"
          >
            <UIcon
              name="i-lucide-external-link"
              class="size-4"
            />
            {{ lien.libelle }}
          </ULink>
        </li>
      </ul>
    </template>
    <template #footer>
      <UButton
        label="Voir l'opportunité"
        icon="i-lucide-arrow-right"
        @click="allerALOpportunite"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { ObjetCree } from '#shared/types/referentiels'

interface OptionsOpportunite {
  membres: { id: string, nom: string, prenom: string, mail: string }[]
  entreprises: string[]
  technologies: string[]
}

const props = defineProps<{
  opportuniteId?: string
  valeursInitiales?: ChampsOpportunite
  membresActuels?: { id: string, nom: string }[]
}>()

const router = useRouter()
const toast = useToast()
// Le membre connecté est l'apporteur proposé pour une nouvelle opportunité.
const { user } = useAuth()
// Charge les membres, les entreprises et les technologies proposés dans les listes déroulantes.
const { data: options, pending: chargementOptions, error: erreurOptions } = await useFetch<OptionsOpportunite>('/api/opportunites/options', {
  default: () => ({ membres: [], entreprises: [], technologies: [] })
})

// Une nouvelle opportunité part du membre connecté comme apporteur, en réseau perso et signalée aujourd'hui.
const form = reactive<ChampsOpportunite>(props.valeursInitiales
  ? { ...props.valeursInitiales, technologies: [...props.valeursInitiales.technologies] }
  : {
      titre: '',
      apporteurId: user.value?.id ?? '',
      clientFinalSecteur: '',
      clientFinalTaille: '',
      ville: '',
      modeCandidaturePrecision: '',
      niveauDiffusion: 'reseau_perso',
      lienAnnonceExterieure: '',
      dateSignal: new Date().toISOString().slice(0, 10),
      technologies: []
    })

// Propose les membres actifs, plus l'apporteur et le moteur actuels s'ils ne le sont plus.
const membres = computed(() => {
  const actifs = (options.value?.membres ?? []).map(m => ({
    ...m,
    label: `${m.prenom} ${m.nom} (${m.mail})`
  }))
  const inactifs = (props.membresActuels ?? [])
    .filter(m => !actifs.some(a => a.id === m.id))
    .map(m => ({ id: m.id, label: `${m.nom} (inactif)` }))
  return [...actifs, ...inactifs]
})
// Ces valeurs n'existent pas encore en base ; les entreprises et technologies seront créées à l'enregistrement.
const saisies = reactive({ entreprises: [] as string[], typesMission: [] as string[], technologies: [] as string[] })

// Ces deux listes réunissent les valeurs de la base et celles saisies dans le formulaire.
const entreprises = computed(() => [...(options.value?.entreprises ?? []), ...saisies.entreprises])
const technologiesDisponibles = computed(() => [...(options.value?.technologies ?? []), ...saisies.technologies])

// Indique si le client final choisi n'est pas encore une entreprise de la base.
const clientFinalNouveau = computed(() => Boolean(form.clientFinal && saisies.entreprises.includes(form.clientFinal)))

// Donne la grille à deux colonnes des trois cartes du formulaire.
const CLASSE_GRILLE = 'grid grid-cols-1 md:grid-cols-2 gap-4'

// Cette aide s'affiche sous le secteur et la taille, qui ne servent que sans client final.
const AIDE_CLIENT_INCONNU = 'À renseigner si le client final n\'est pas connu.'

// Les options viennent des codes partagés avec le serveur (shared/utils/opportunites.ts).
const sources = optionsDe(LIBELLES_SOURCE)
const niveaux = optionsDe(LIBELLES_NIVEAU)
const modes = optionsDe(LIBELLES_MODE)
const temperatures = optionsDe(LIBELLES_TEMPERATURE)
const timings = optionsDe(LIBELLES_TIMING)
const modesCandidature = optionsDe(LIBELLES_MODE_CANDIDATURE)

// Explique chaque niveau de diffusion, sous son libellé.
const DESCRIPTIONS_DIFFUSION: Record<keyof typeof LIBELLES_NIVEAU_DIFFUSION, string> = {
  libre: 'Le relais public de l\'opportunité est autorisé.',
  reseau_perso: 'Partage de personne à personne, choix recommandé.',
  interne_strict: 'Réservé aux membres du collectif.'
}
// Ajoute ces explications aux options du niveau de diffusion.
const niveauxDiffusion = optionsDe(LIBELLES_NIVEAU_DIFFUSION).map(option => ({
  ...option,
  description: DESCRIPTIONS_DIFFUSION[option.value]
}))

// La base n'impose aucune valeur à ces deux champs : ces listes ne sont que des propositions.
const typesMission = computed(() => ['Run', 'Build', 'Expertise', ...saisies.typesMission])
const charges = ['Temps plein', '3-4 jours par semaine', '1-2 jours par semaine']

// Retient le texte tapé dans la recherche de chaque liste ouverte à la saisie.
const recherches = reactive({ typeMission: '', clientFinal: '', technologies: '' })

// « Créer … » n'est proposé que pour une valeur absente de la liste, sans tenir compte de la casse,
// car la base refuse deux noms qui ne diffèrent que par la casse. La valeur 'always' le propose
// même si la recherche trouve des valeurs proches (« SQL » alors que « SQL Server » existe).
function creationProposee(recherche: string, existantes: string[]) {
  const valeur = recherche.trim().toLowerCase()
  return Boolean(valeur) && !existantes.some(v => v.toLowerCase() === valeur) ? 'always' : false
}

// « Créer … » émet seulement l'événement create : c'est à nous d'ajouter la valeur à sa liste et de la sélectionner.
// Une valeur déjà présente à la casse près est reprise telle quelle.
function ajouterSaisie(ajoutees: string[], existantes: string[], saisie: string): string | undefined {
  const valeur = saisie.trim()
  if (!valeur) return undefined
  const existante = existantes.find(v => v.toLowerCase() === valeur.toLowerCase())
  if (existante) return existante
  ajoutees.push(valeur)
  return valeur
}

// Ajoute l'entreprise saisie à la liste et la choisit comme client final.
function creerClientFinal(nom: string) {
  form.clientFinal = ajouterSaisie(saisies.entreprises, entreprises.value, nom)
}

// Ajoute le type de mission saisi à la liste et le choisit.
function creerTypeMission(type: string) {
  form.typeMission = ajouterSaisie(saisies.typesMission, typesMission.value, type)
}

// Ajoute la technologie saisie à la liste et à la sélection.
function creerTechnologie(nom: string) {
  const technologie = ajouterSaisie(saisies.technologies, technologiesDisponibles.value, nom)
  if (technologie && !form.technologies.includes(technologie)) form.technologies.push(technologie)
  // La sélection multiple reste ouverte : on vide la recherche pour taper la technologie suivante.
  recherches.technologies = ''
}

// Montre l'attente sur le bouton pendant l'envoi.
const enregistrement = ref(false)

// Retient l'opportunité enregistrée, pour ouvrir sa fiche ensuite.
const idOpportunite = ref<string>()
// Liste les liens vers les éléments créés avec l'opportunité et encore à compléter.
const liensACompleter = ref<{ libelle: string, to: string }[]>([])

// Ouvre la fenêtre des éléments créés tant qu'il reste des liens à proposer.
const completionOuverte = computed({
  get: () => liensACompleter.value.length > 0,
  // L'opportunité est déjà enregistrée : fermer la fenêtre (Échap, clic à côté) mène aussi à sa fiche.
  set: (ouverte) => {
    if (!ouverte) allerALOpportunite()
  }
})

// Ouvre la fiche de l'opportunité enregistrée.
function allerALOpportunite() {
  return router.push(`/opportunites/${idOpportunite.value}`)
}

// Prépare un lien par entreprise et par technologie créées, vers la page qui permet de les compléter.
function liensVers(objetsCrees: { entreprises: ObjetCree[], technologies: ObjetCree[] }) {
  return [
    ...objetsCrees.entreprises.map(e => ({
      libelle: `Compléter l'entreprise « ${e.nom} » (secteur, taille, ville)`,
      to: `/entreprises/${e.id}`
    })),
    ...objetsCrees.technologies.map(t => ({
      libelle: `Rattacher la technologie « ${t.nom} » à sa famille`,
      to: `/technologies/${t.id}`
    }))
  ]
}

// La technologie principale est vidée quand on la retire de la sélection.
watch(() => form.technologies, (selection) => {
  if (form.technologiePrincipale && !selection.includes(form.technologiePrincipale)) {
    form.technologiePrincipale = undefined
  }
}, { deep: true })

// Le client final est vidé s'il disparaît de la liste des entreprises.
watch(entreprises, (liste) => {
  if (form.clientFinal && !liste.includes(form.clientFinal)) {
    form.clientFinal = undefined
  }
})

// Le champ du lien disparaît en interne strict : on vide aussi sa valeur, pour ne pas l'envoyer.
watch(() => form.niveauDiffusion, (niveau) => {
  if (niveau === 'interne_strict') form.lienAnnonceExterieure = ''
})

// Crée ou modifie l'opportunité, puis propose de compléter les éléments créés ou ouvre la fiche.
async function enregistrer() {
  if (!form.titre.trim()) {
    toast.add({ title: 'Le titre est obligatoire.', color: 'error' })
    return
  }
  if (!form.apporteurId) {
    toast.add({ title: 'Sélectionnez un apporteur.', color: 'error' })
    return
  }

  const modification = Boolean(props.opportuniteId)
  enregistrement.value = true
  try {
    const resultat = await $fetch<{ id: string, objetsCrees: { entreprises: ObjetCree[], technologies: ObjetCree[] } }>(
      modification ? `/api/opportunites/${props.opportuniteId}` : '/api/opportunites',
      {
        method: modification ? 'PATCH' : 'POST',
        body: {
          ...form,
          clientFinal: form.clientFinal?.trim() || undefined,
          clientFinalSecteur: form.clientFinalSecteur.trim() || undefined,
          clientFinalTaille: form.clientFinalTaille.trim() || undefined,
          typeMission: form.typeMission?.trim() || undefined,
          modeCandidaturePrecision: form.modeCandidaturePrecision.trim() || undefined,
          lienAnnonceExterieure: form.lienAnnonceExterieure.trim() || undefined
        }
      }
    )
    toast.add({ title: modification ? 'Opportunité modifiée' : 'Opportunité créée avec succès', color: 'success' })
    idOpportunite.value = resultat.id
    // La fenêtre s'ouvre dès que cette liste n'est plus vide ; sinon, il n'y a rien à compléter.
    const liens = liensVers(resultat.objetsCrees)
    if (liens.length) liensACompleter.value = liens
    else await allerALOpportunite()
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: modification ? 'Modification impossible' : 'Création impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
