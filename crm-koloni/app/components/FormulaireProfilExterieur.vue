<!--
  Formulaire d'un profil extérieur, commun à la création (POST /api/profils-exterieurs)
  et à la modification (PATCH /api/profils-exterieurs/[id]).
  Les champs suivent la table profil_exterieur : le niveau est envoyé en code (operationnel, senior,
  expert) et affiché en libellé ; une technologie inconnue est créée à l'enregistrement.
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
        to="/profils-exterieurs"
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

  <!-- Après l'enregistrement : les technologies créées à la volée, à rattacher à leur famille
       (nouvel onglet) ; fermer la fenêtre mène à la fiche du profil -->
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
  // Absent : création ; présent : modification de ce profil
  profilId?: string
  // Valeurs de départ (la fiche à modifier) ; sans elles, celles d'un nouveau profil
  valeursInitiales?: ChampsProfilExterieur
}>()

const emit = defineEmits<{
  // Profil modifié : la page recharge la fiche
  enregistre: []
}>()

const router = useRouter()
const toast = useToast()

// Technologies existantes : la même liste que le formulaire d'opportunité
const { data: options, refresh: rechargerOptions } = await useFetch<{ technologies: string[] }>('/api/opportunites/options', {
  default: () => ({ technologies: [] })
})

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

// Options du niveau, déduites des codes partagés avec le serveur (shared/utils/opportunites.ts)
const niveaux = optionsDe(LIBELLES_NIVEAU)

// Technologies saisies qui n'existaient pas encore (créées à l'enregistrement)
const technologiesSaisies = ref<string[]>([])
const technologiesDisponibles = computed(() => [...options.value.technologies, ...technologiesSaisies.value])
const rechercheTechnologie = ref('')

// « Créer … » n'est proposé que pour une technologie absente de la liste, sans tenir compte de la casse
// (la base refuse les doublons de nom à la casse près)
const creationProposee = computed(() => {
  const valeur = rechercheTechnologie.value.trim().toLowerCase()
  return Boolean(valeur) && !technologiesDisponibles.value.some(t => t.toLowerCase() === valeur) ? 'always' : false
})

// « Créer … » émet seulement l'événement create : on ajoute la technologie à la liste puis on la sélectionne
function creerTechnologie(saisie: string) {
  const valeur = saisie.trim()
  if (!valeur) return
  const existante = technologiesDisponibles.value.find(t => t.toLowerCase() === valeur.toLowerCase())
  const technologie = existante ?? valeur
  if (!existante) technologiesSaisies.value.push(valeur)
  if (!form.technologies.includes(technologie)) form.technologies.push(technologie)
  // La sélection multiple reste ouverte : on vide la recherche pour taper la technologie suivante
  rechercheTechnologie.value = ''
}

const enregistrement = ref(false)
const idProfil = ref<string>()
const technologiesACompleter = ref<ObjetCree[]>([])

const completionOuverte = computed({
  get: () => technologiesACompleter.value.length > 0,
  // Fermer la fenêtre (Échap, clic à côté) mène aussi à la fiche du profil
  set: (ouverte) => {
    if (!ouverte) terminer()
  }
})

// Création : on va sur la fiche du profil ; modification : la page recharge la fiche
async function terminer() {
  technologiesACompleter.value = []
  if (props.profilId) emit('enregistre')
  else await router.push(`/profils-exterieurs/${idProfil.value}`)
}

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
        // null plutôt qu'undefined : en modification, un champ vidé doit être effacé, pas ignoré
        body: { ...form, niveau: form.niveau ?? null, tjm: form.tjm ?? null }
      }
    )
    toast.add({ title: modification ? 'Profil modifié' : 'Profil extérieur enregistré', color: 'success' })
    idProfil.value = resultat.id
    // Les technologies créées font maintenant partie de la liste de la base
    await rechargerOptions()
    technologiesSaisies.value = []
    // Rien de nouveau à compléter : on termine tout de suite ; sinon la fenêtre s'ouvre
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
