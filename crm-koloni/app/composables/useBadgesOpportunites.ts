/**
 * Ce fichier construit les pastilles des opportunités, pour toutes les vues qui en affichent une liste.
 */

// La clé doit être identique à l'infobulle de la pastille : TableauOpportunites s'en sert pour la placer.
export const OPPORTUNITE_BADGE_COLUMNS = [
  { key: 'Client final', label: 'Client', width: 'w-32' },
  { key: 'Ville', label: 'Ville', width: 'w-28' }
] as const

/** Donne les couleurs attribuées aux technologies, dans cet ordre. */
const BADGE_PALETTE: NuxtUiColor[] = [
  'secondary', 'violet', 'pink', 'orange', 'teal',
  'cyan', 'rose', 'indigo', 'lime', 'fuchsia', 'purple'
]

/**
 * Associe chaque valeur à une couleur de la palette, réutilisée en boucle au-delà de sa taille.
 * Le tri rend les couleurs indépendantes de l'ordre des données.
 */
function buildColorMap(values: (string | undefined)[]): Record<string, NuxtUiColor> {
  const unique = [...new Set(values.filter(Boolean) as string[])].sort()
  return Object.fromEntries(unique.map((v, i) => [v, BADGE_PALETTE[i % BADGE_PALETTE.length]!]))
}

/** Renvoie les couleurs des technologies et la fonction qui construit les pastilles d'une opportunité. */
export function useOpportuniteBadges(opportunites: Ref<Opportunite[] | null | undefined>) {
  // Donne une couleur à chaque technologie présente dans la liste.
  const technologieColors = computed(() => buildColorMap((opportunites.value ?? []).flatMap(o => o.technologies ?? [])))

  // Construit les pastilles d'une opportunité ; un champ vide n'en a pas.
  function getOpportuniteBadges(o: Opportunite): BadgeItem[] {
    const badges: BadgeItem[] = []
    for (const techno of o.technologies ?? []) {
      badges.push({
        label: techno,
        color: technologieColors.value[techno] ?? 'secondary',
        to: `/opportunites?technologie=${encodeURIComponent(techno)}`
      })
    }
    if (o.ville) {
      badges.push({ label: o.ville, color: 'neutral', icon: 'i-lucide-map-pin', tooltip: 'Ville' })
    }
    if (o.mode) {
      badges.push({ label: o.mode, color: 'neutral', icon: 'i-lucide-laptop', tooltip: 'Mode' })
    }
    if (o.clientFinal) {
      badges.push({ label: o.clientFinal, color: 'neutral', icon: 'i-lucide-building-2', tooltip: 'Client final' })
    }
    return badges
  }

  return { technologieColors, getOpportuniteBadges }
}
