<!--
  ListePersonnes : affiche un groupe de personnes en puces, que l'on peut retirer une par une.
  Rien n'est affiché si la liste est vide.
  Le composant ne supprime rien : la page décide quoi faire d'un retrait,
  en général changer un état (un positionnement passe à « Retiré ») pour garder l'historique.
  Props :
    personnes          : personnes à afficher.
    label              : titre du groupe, suivi du nombre total de personnes, catégories masquées comprises.
    color              : couleur du compteur et des puces hors catégorie, 'primary' par défaut.
    display            : texte de chaque puce, 'nomComplet' (par défaut) ou 'mail'.
    retirable          : affiche la croix, avec un booléen pour toutes les puces ou une fonction par personne ;
                         false par défaut.
    categories         : catégories possibles, chacune avec sa couleur (facultatif). Les puces sont alors regroupées
                         selon personne.categorie, et une case à cocher par catégorie permet de l'afficher ou non.
    categoriesMasquees : labels des catégories décochées au départ, par exemple ['Retiré'].
  Événements :
    retirer(personne) : émis après confirmation, quand on clique sur la croix d'une puce.
-->
<template>
  <section
    v-if="personnes.length > 0"
    class="space-y-3"
  >
    <header class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div class="flex items-center gap-2">
        <p class="text-sm font-medium text-toned">
          {{ label }}
        </p>
        <UBadge
          :label="String(personnes.length)"
          :color="color"
          size="sm"
          variant="soft"
        />
      </div>
      <!-- Chaque catégorie a sa case, de la couleur de ses puces : cochée, son groupe est affiché. -->
      <UCheckbox
        v-for="categorie in categories"
        :key="categorie.label"
        :model-value="!masquees.includes(categorie.label)"
        :label="`${categorie.label} (${personnesDe(categorie.label).length})`"
        :color="categorie.color ?? color"
        @update:model-value="basculer(categorie.label)"
      />
    </header>

    <!-- Chaque groupe affiche le titre de sa catégorie, puis ses puces. -->
    <div
      v-for="groupe in groupes"
      :key="groupe.titre ?? ''"
      class="space-y-1"
    >
      <p
        v-if="groupe.titre"
        class="text-xs text-muted"
      >
        {{ groupe.titre }}
      </p>
      <ul class="flex flex-wrap gap-2">
        <!-- Chaque personne a sa puce, suivie d'une croix si elle est retirable. -->
        <li
          v-for="personne in groupe.personnes"
          :key="personne.id"
          class="max-w-xs"
        >
          <UBadge
            :color="groupe.couleur"
            variant="subtle"
            class="max-w-full gap-1.5 rounded-full px-3"
          >
            <span class="truncate">{{ libellePuce(personne) }}</span>
            <!-- bg-current reprend la couleur du texte : le survol convient donc à toutes les couleurs de puce. -->
            <button
              v-if="estRetirable(personne)"
              type="button"
              class="shrink-0 rounded-full p-0.5 transition-colors hover:bg-current/15"
              :aria-label="`Retirer ${libellePuce(personne)}`"
              @click="personneARetirer = personne"
            >
              <UIcon
                name="i-lucide-x"
                class="size-3"
              />
            </button>
          </UBadge>
        </li>
      </ul>
    </div>

    <!-- La croix ouvre cette fenêtre : « retirer » n'est émis qu'après validation. -->
    <FenetreConfirmation
      v-model:open="confirmationOuverte"
      title="Confirmer le retrait"
      :description="personneARetirer ? `Retirer ${libellePuce(personneARetirer)} de « ${label} » ?` : undefined"
      confirm-label="Retirer"
      @confirmer="confirmerRetrait"
    />
  </section>
</template>

<script lang="ts" setup>
const props = withDefaults(defineProps<{
  personnes: PersonneListee[]
  label: string
  color?: NuxtUiColor
  display?: 'nomComplet' | 'mail'
  retirable?: boolean | ((personne: PersonneListee) => boolean)
  categories?: CategoriePersonne[]
  categoriesMasquees?: string[]
}>(), {
  color: 'primary',
  display: 'nomComplet',
  retirable: false,
  categories: undefined,
  categoriesMasquees: () => []
})

const emit = defineEmits<{ retirer: [personne: PersonneListee] }>()

// La fenêtre de confirmation est ouverte tant qu'une personne est retenue ici ; la fermer annule le retrait.
const personneARetirer = ref<PersonneListee | null>(null)

// Ouvre la fenêtre dès qu'une personne est à retirer, et l'oublie quand on ferme (Échap, clic à côté).
const confirmationOuverte = computed({
  get: () => personneARetirer.value !== null,
  set: (ouverte) => {
    if (!ouverte) personneARetirer.value = null
  }
})

// Transmet à la page la personne à retirer, puis l'oublie.
function confirmerRetrait() {
  if (personneARetirer.value) emit('retirer', personneARetirer.value)
  personneARetirer.value = null
}

// Retient les labels des catégories décochées ; la prop categoriesMasquees donne ceux du départ.
const masquees = ref<string[]>([...props.categoriesMasquees])

// Affiche une catégorie si elle était masquée, la masque sinon.
function basculer(categorie: string) {
  masquees.value = masquees.value.includes(categorie)
    ? masquees.value.filter(c => c !== categorie)
    : [...masquees.value, categorie]
}

// Renvoie les personnes d'une catégorie, pour le compteur de sa case et le contenu de son groupe.
function personnesDe(categorie: string): PersonneListee[] {
  return props.personnes.filter(p => p.categorie === categorie)
}

// Sans catégorie, toutes les puces forment un seul groupe sans titre.
const groupes = computed<{ titre?: string, couleur: NuxtUiColor, personnes: PersonneListee[] }[]>(() => {
  if (!props.categories) return [{ couleur: props.color, personnes: props.personnes }]
  return props.categories
    .filter(c => !masquees.value.includes(c.label))
    .map(c => ({ titre: c.label, couleur: c.color ?? props.color, personnes: personnesDe(c.label) }))
    .filter(g => g.personnes.length > 0)
})

// Indique si la puce a une croix : retirable vaut pour toutes les puces, ou décide pour chaque personne.
function estRetirable(personne: PersonneListee): boolean {
  return typeof props.retirable === 'function' ? props.retirable(personne) : props.retirable
}

// Renvoie le texte de la puce : le mail, ou le prénom suivi du nom.
function libellePuce(personne: PersonneListee): string {
  return props.display === 'mail' ? personne.mail : `${personne.prenom} ${personne.nom}`
}
</script>
