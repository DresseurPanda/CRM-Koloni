<!--
  TableauOpportunites : affiche une liste d'opportunités dans un tableau UTable (EF-06).
  Une barre colorée selon le statut précède le titre de chaque ligne.
  Sur un petit écran, les autres colonnes sont cachées et leurs informations passent sous le titre.
  Props :
    opportunites : opportunités à afficher.
    getBadges    : fonction qui renvoie les pastilles d'une opportunité (voir useOpportuniteBadges).
    columns      : clés des colonnes de pastilles à afficher ('Client final', 'Ville'), toutes par défaut.
    titreTo      : fonction qui renvoie le lien du titre ; sans elle, le titre n'est pas cliquable (facultatif).
-->
<template>
  <UTable
    :data="opportunites"
    :columns="colonnesTableau"
    :ui="{
      th: 'text-[10px] uppercase tracking-wide text-dimmed py-1',
      td: 'py-2 align-middle'
    }"
  />
</template>

<script lang="ts" setup>
import type { TableColumn } from '@nuxt/ui'

const props = defineProps<{
  opportunites: Opportunite[]
  getBadges: (o: Opportunite) => BadgeItem[]
  columns?: string[]
  titreTo?: (o: Opportunite) => string
}>()

// Les cellules sont construites avec h(), qui a besoin des composants eux-mêmes et non de leur nom.
const UBadge = resolveComponent('UBadge')
const UTooltip = resolveComponent('UTooltip')
const NuxtLink = resolveComponent('NuxtLink')

// Donne le style du titre de l'opportunité, avec ou sans lien.
const CLASSE_TITRE = 'font-medium text-sm text-highlighted'

// Cache une colonne sur un petit écran, où son contenu est affiché sous le titre.
const GRAND_ECRAN = 'max-xl:hidden'

// Garde les colonnes de pastilles demandées par la prop columns, dans l'ordre de OPPORTUNITE_BADGE_COLUMNS.
const colonnesPastilles = computed(() =>
  props.columns
    ? OPPORTUNITE_BADGE_COLUMNS.filter(c => props.columns!.includes(c.key))
    : OPPORTUNITE_BADGE_COLUMNS
)

// Affiche la pastille d'une colonne (Client final, Ville), cliquable si elle porte un lien.
function pastilleColonne(o: Opportunite, col: typeof OPPORTUNITE_BADGE_COLUMNS[number]) {
  // Le champ tooltip n'est pas affiché ici : il sert à reconnaître la pastille de cette colonne.
  const badge = props.getBadges(o).find(b => b.tooltip === col.key)
  if (!badge) return null
  // Le texte, la couleur et les icônes de la pastille viennent de getBadges.
  const pastille = h(UBadge, {
    color: badge.color,
    leadingIcon: badge.icon,
    trailingIcon: badge.trailingIcon,
    variant: 'soft',
    size: 'md'
  }, () => badge.label)
  return h(UTooltip, { text: col.label }, () =>
    badge.to ? h(NuxtLink, { to: badge.to }, () => pastille) : pastille
  )
}

// Affiche le statut dans une pastille pleine, de la même couleur que sur la fiche de l'opportunité.
function pastilleStatut(o: Opportunite) {
  return h(UTooltip, { text: 'Statut' }, () =>
    h(UBadge, { color: STATUTS_OPPORTUNITE[o.statut]?.couleur, variant: 'solid', size: 'md' }, () => o.statut)
  )
}

// Affiche la température ; elle est facultative, donc rien ne s'affiche si elle n'est pas renseignée.
function pastilleTemperature(o: Opportunite) {
  const t = o.temperature
  if (!t) return null
  return h(UTooltip, { text: 'Température' }, () =>
    h(UBadge, { color: COULEURS_TEMPERATURE[t], variant: 'soft', size: 'md' }, () => t)
  )
}

// Réunit sous le titre, sur un petit écran, les informations des colonnes cachées.
function resumePetitEcran(o: Opportunite) {
  return h('div', { class: 'mt-1.5 space-y-1.5 xl:hidden' }, [
    h('div', { class: 'flex flex-wrap gap-1' }, [
      pastilleStatut(o),
      pastilleTemperature(o),
      ...colonnesPastilles.value.map(col => pastilleColonne(o, col))
    ]),
    h('p', { class: 'text-xs' }, `${o.apporteur}, le ${formaterDate(o.dateSignal)}`)
  ])
}

// Décrit les colonnes du tableau, de gauche à droite.
const colonnesTableau = computed<TableColumn<Opportunite>[]>(() => [
  // La barre prend la couleur du statut ; sa colonne n'a pas de titre.
  {
    id: 'bar',
    header: '',
    meta: { class: { th: 'w-1 p-0', td: 'w-1 p-0 pr-2' } },
    cell: ({ row }) => h('div', {
      // Un statut inconnu de l'application prend la couleur de Signal.
      class: ['w-1 rounded-sm self-stretch', (STATUTS_OPPORTUNITE[row.original.statut] ?? STATUTS_OPPORTUNITE.Signal).barre],
      style: 'min-height: 2rem'
    })
  },

  // Le titre est cliquable si la prop titreTo est fournie.
  {
    accessorKey: 'titre',
    header: 'Titre',
    meta: { class: { td: 'whitespace-normal xl:min-w-48' } },
    cell: ({ row }) => {
      const to = props.titreTo?.(row.original)
      const titre = to
        ? h(NuxtLink, { to, class: `${CLASSE_TITRE} hover:underline` }, () => row.original.titre)
        : h('p', { class: CLASSE_TITRE }, row.original.titre)
      return [titre, resumePetitEcran(row.original)]
    }
  },

  // Chaque colonne de pastilles (Client final, Ville) affiche une pastille.
  ...colonnesPastilles.value.map((col): TableColumn<Opportunite> => ({
    id: col.key,
    header: col.label,
    meta: { class: { th: `${col.width} text-center ${GRAND_ECRAN}`, td: `${col.width} text-center ${GRAND_ECRAN}` } },
    cell: ({ row }) => pastilleColonne(row.original, col)
  })),

  // Les vues Perdues et Relance exposent le détail métier porté par chaque ligne.
  ...(props.opportunites.some(o => o.raisonPerte)
    ? [{
        id: 'raisonPerte',
        header: 'Raison de la perte',
        meta: { class: { th: 'min-w-48', td: 'text-sm' } },
        cell: ({ row }: { row: { original: Opportunite } }) => row.original.raisonPerte ?? ''
      } as TableColumn<Opportunite>]
    : []),
  ...(props.opportunites.some(o => o.dateRelance)
    ? [{
        id: 'dateRelance',
        header: 'Date de relance',
        meta: { class: { th: 'w-32 text-center', td: 'text-center text-sm' } },
        cell: ({ row }: { row: { original: Opportunite } }) => row.original.dateRelance ? formaterDate(row.original.dateRelance) : ''
      } as TableColumn<Opportunite>]
    : []),

  // L'apporteur est affiché en texte simple.
  {
    accessorKey: 'apporteur',
    header: 'Apporteur',
    meta: { class: { th: `w-32 ${GRAND_ECRAN}`, td: `w-32 text-sm ${GRAND_ECRAN}` } }
  },

  // La température est facultative : la cellule reste vide si elle n'est pas renseignée.
  {
    id: 'temperature',
    header: 'Température',
    meta: { class: { th: `w-28 text-center ${GRAND_ECRAN}`, td: `w-28 text-center ${GRAND_ECRAN}` } },
    cell: ({ row }) => pastilleTemperature(row.original)
  },

  // Le statut a une pastille pleine, contrairement aux autres colonnes.
  {
    id: 'statut',
    header: 'Statut',
    meta: { class: { th: `w-28 text-center ${GRAND_ECRAN}`, td: `w-28 text-center ${GRAND_ECRAN}` } },
    cell: ({ row }) => pastilleStatut(row.original)
  },

  // La date du signal est affichée au format JJ/MM/AAAA.
  {
    accessorKey: 'dateSignal',
    header: 'Date signal',
    meta: { class: { th: `w-28 text-center ${GRAND_ECRAN}`, td: `w-28 text-center text-sm ${GRAND_ECRAN}` } },
    cell: ({ row }) => formaterDate(row.original.dateSignal)
  }
])
</script>
