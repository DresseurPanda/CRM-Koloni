<!--
  FormulaireProfilExterieur : crée ou modifie la fiche d'un profil extérieur (EF-20).
  Une technologie inconnue est créée à l'enregistrement, puis une fenêtre propose de la compléter.
  Props :
    profilId         : profil à modifier ; sans lui, le formulaire crée un profil (facultatif).
    valeursInitiales : valeurs de la fiche à modifier (facultatif).
  Événements :
    enregistre : émis une fois le profil modifié, pour que la page recharge la fiche.
-->
<template>
  <UForm
    :state="form"
    class="space-y-5"
    @submit="enregistrer"
  >
    <CarteTitree
      icon="i-lucide-user"
      title="Identité & Contact"
    >
      <section class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <UFormField
          label="Prénom"
          name="prenom"
          required
        >
          <UInput
            v-model="form.prenom"
            placeholder="Prénom"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Nom"
          name="nom"
          required
        >
          <UInput
            v-model="form.nom"
            placeholder="Nom"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Moyen de contact"
          name="moyenContact"
          help="Mail, téléphone ou autre canal pour le recontacter"
          required
        >
          <UInput
            v-model="form.moyenContact"
            placeholder="Mail, téléphone..."
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Lien LinkedIn"
          name="lienLinkedin"
        >
          <UInput
            v-model="form.lienLinkedin"
            placeholder="https://www.linkedin.com/in/..."
            class="w-full"
          />
        </UFormField>
      </section>
    </CarteTitree>

    <CarteTitree
      icon="i-lucide-code"
      title="Compétences & Expériences"
    >
      <section class="space-y-4">
        <UFormField
          label="Technologies"
          name="technologies"
        >
          <UInputMenu
            v-model="form.technologies"
            v-model:search-term="rechercheTechnologie"
            :items="technologiesDisponibles"
            multiple
            :create-item="creationProposee"
            placeholder="Rechercher, choisir ou ajouter des technologies"
            class="w-full"
            @create="creerTechnologie"
          />
        </UFormField>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <UFormField
            label="Niveau"
            name="niveau"
          >
            <USelect
              v-model="form.niveau"
              :items="niveaux"
              placeholder="Sélectionner le niveau"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="TJM souhaité (€)"
            name="tjm"
          >
            <UInputNumber
              v-model="form.tjm"
              :min="0"
              :step="10"
              placeholder="Ex. 550"
              class="w-full"
            />
          </UFormField>
        </div>

        <UFormField
          label="Expériences clés"
          name="experiencesCles"
        >
          <UTextarea
            v-model="form.experiencesCles"
            :rows="3"
            placeholder="Résumé des expériences..."
            class="w-full"
          />
        </UFormField>
      </section>
    </CarteTitree>

    <CarteTitree
      icon="i-lucide-calendar"
      title="Localisation & Disponibilité"
    >
      <section class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <UFormField
          label="Ville"
          name="ville"
        >
          <UInput
            v-model="form.ville"
            placeholder="Ex. Toulouse, Paris..."
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Disponibilité"
          name="disponibilite"
        >
          <UInput
            v-model="form.disponibilite"
            placeholder="Immédiate, À partir du..."
            class="w-full"
          />
        </UFormField>
      </section>
    </CarteTitree>

    <footer class="flex items-center justify-end gap-3 pt-4">
      <UButton
        v-if="!profilId"
        to="/consultants"
        variant="ghost"
        color="neutral"
      >
        Annuler
      </UButton>
      <UButton
        type="submit"
        :loading="enregistrement"
        :icon="profilId ? 'i-lucide-save' : 'i-lucide-check'"
      >
        {{ profilId ? 'Enregistrer les modifications' : 'Enregistrer le profil' }}
      </UButton>
    </footer>
  </UForm>

  <!-- Les liens s'ouvrent dans un nouvel onglet, pour pouvoir compléter toutes les technologies créées. -->
  <UModal
    v-model:open="completionOuverte"
    title="Informations à compléter"
    :description="`Le profil est ${profilId ? 'modifié' : 'créé'}. Ces technologies viennent d'être ajoutées : complétez-les sur leur page.`"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <ul class="space-y-2">
        <li
          v-for="technologie in technologiesACompleter"
          :key="technologie.id"
        >
          <ULink
            :to="`/technologies/${technologie.id}`"
            target="_blank"
            class="inline-flex items-center gap-1.5"
          >
            <UIcon
              name="i-lucide-external-link"
              class="size-4"
            />
            Rattacher la technologie « {{ technologie.nom }} » à sa famille
          </ULink>
        </li>
      </ul>
    </template>
    <template #footer>
      <UButton
        label="Voir le profil"
        icon="i-lucide-arrow-right"
        @click="terminer"
      />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { ObjetCree } from '#shared/types/referentiels'

const props = defineProps<{
  profilId?: string
  valeursInitiales?: ChampsProfilExterieur
}>()

const emit = defineEmits<{
  enregistre: []
}>()

const router = useRouter()
const toast = useToast()

// Charge les technologies existantes, avec la même route que le formulaire d'opportunité.
const { data: options, refresh: rechargerOptions } = await useFetch<{ technologies: string[] }>('/api/opportunites/options', {
  default: () => ({ technologies: [] })
})

// Le formulaire part des valeurs de la fiche, ou de champs vides pour un nouveau profil.
const form = reactive<ChampsProfilExterieur>(props.valeursInitiales
  ? { ...props.valeursInitiales, technologies: [...props.valeursInitiales.technologies] }
  : {
      prenom: '',
      nom: '',
      moyenContact: '',
      lienLinkedin: '',
      experiencesCles: '',
      ville: '',
      disponibilite: '',
      technologies: []
    })

// Les options viennent des codes partagés avec le serveur (shared/utils/opportunites.ts).
const niveaux = optionsDe(LIBELLES_NIVEAU)

// Ces technologies n'existent pas encore en base : elles seront créées à l'enregistrement.
const technologiesSaisies = ref<string[]>([])
// Réunit les technologies de la base et celles saisies dans le formulaire.
const technologiesDisponibles = computed(() => [...options.value.technologies, ...technologiesSaisies.value])
// Retient le texte tapé dans la recherche de technologies.
const rechercheTechnologie = ref('')

// « Créer … » n'est proposé que pour une technologie absente de la liste, sans tenir compte de la casse,
// car la base refuse deux noms qui ne diffèrent que par la casse.
const creationProposee = computed(() => {
  const valeur = rechercheTechnologie.value.trim().toLowerCase()
  return Boolean(valeur) && !technologiesDisponibles.value.some(t => t.toLowerCase() === valeur) ? 'always' : false
})

// « Créer … » émet seulement l'événement create : c'est à nous d'ajouter la technologie et de la sélectionner.
function creerTechnologie(saisie: string) {
  const valeur = saisie.trim()
  if (!valeur) return
  const existante = technologiesDisponibles.value.find(t => t.toLowerCase() === valeur.toLowerCase())
  const technologie = existante ?? valeur
  if (!existante) technologiesSaisies.value.push(valeur)
  if (!form.technologies.includes(technologie)) form.technologies.push(technologie)
  // La sélection multiple reste ouverte : on vide la recherche pour taper la technologie suivante.
  rechercheTechnologie.value = ''
}

// Montre l'attente sur le bouton pendant l'envoi.
const enregistrement = ref(false)
// Retient le profil enregistré, pour la suite de la saisie.
const idProfil = ref<string>()
// Liste les technologies créées avec le profil et encore à compléter.
const technologiesACompleter = ref<ObjetCree[]>([])

// Ouvre la fenêtre des technologies créées tant qu'il en reste à compléter.
const completionOuverte = computed({
  get: () => technologiesACompleter.value.length > 0,
  // Le profil est déjà enregistré : fermer la fenêtre (Échap, clic à côté) termine aussi la saisie.
  set: (ouverte) => {
    if (!ouverte) terminer()
  }
})

// Après une création, ouvre la fiche du profil ; après une modification, prévient la page, qui recharge la fiche.
async function terminer() {
  technologiesACompleter.value = []
  if (props.profilId) emit('enregistre')
  else await router.push(`/profils-exterieurs/${idProfil.value}`)
}

// Crée ou modifie le profil, puis propose de compléter les technologies créées.
async function enregistrer() {
  if (!form.prenom.trim() || !form.nom.trim() || !form.moyenContact.trim()) {
    toast.add({ title: 'Le prénom, le nom et le moyen de contact sont obligatoires.', color: 'error' })
    return
  }

  const modification = Boolean(props.profilId)
  enregistrement.value = true
  try {
    const resultat = await $fetch<{ id: string, objetsCrees: { technologies: ObjetCree[] } }>(
      modification ? `/api/profils-exterieurs/${props.profilId}` : '/api/profils-exterieurs',
      {
        method: modification ? 'PATCH' : 'POST',
        // En modification, un champ vidé doit être effacé (null) et non ignoré (undefined).
        body: { ...form, niveau: form.niveau ?? null, tjm: form.tjm ?? null }
      }
    )
    toast.add({ title: modification ? 'Profil modifié' : 'Profil extérieur enregistré', color: 'success' })
    idProfil.value = resultat.id
    // Les technologies créées font maintenant partie de la liste de la base.
    await rechargerOptions()
    technologiesSaisies.value = []
    // La fenêtre s'ouvre dès que cette liste n'est plus vide ; sinon, il n'y a rien à compléter.
    if (resultat.objetsCrees.technologies.length) technologiesACompleter.value = resultat.objetsCrees.technologies
    else await terminer()
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: modification ? 'Modification impossible' : 'Création impossible', description: message, color: 'error' })
  } finally {
    enregistrement.value = false
  }
}
</script>
