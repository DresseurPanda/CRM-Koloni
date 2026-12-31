/**
 * Ce fichier regroupe les couleurs partagées par les écrans des opportunités.
 *
 * Les couleurs sont choisies par code, puis les tables du statut et de la température sont indexées
 * par libellé, car l'API renvoie des libellés.
 */

// « barre » donne la couleur du trait affiché à gauche d'une ligne du tableau.
const COULEURS_PAR_STATUT: Record<keyof typeof LIBELLES_STATUT, { couleur: NuxtUiColor, barre: string }> = {
  signal: { couleur: 'neutral', barre: 'bg-neutral-400' },
  matching: { couleur: 'info', barre: 'bg-info-500' },
  propose: { couleur: 'warning', barre: 'bg-warning-500' },
  en_discussion: { couleur: 'warning', barre: 'bg-warning-500' },
  signe: { couleur: 'success', barre: 'bg-success-500' },
  perdu: { couleur: 'error', barre: 'bg-error-500' },
  en_pause: { couleur: 'neutral', barre: 'bg-neutral-400' }
}

/** Donne les couleurs d'un statut à partir de son libellé. */
export const STATUTS_OPPORTUNITE = Object.fromEntries(
  Object.entries(COULEURS_PAR_STATUT).map(([code, couleurs]) => [LIBELLES_STATUT[code as keyof typeof LIBELLES_STATUT], couleurs])
) as Record<StatutOpportunite, { couleur: NuxtUiColor, barre: string }>

// Donne la couleur du badge de chaque température.
const COULEURS_PAR_TEMPERATURE: Record<keyof typeof LIBELLES_TEMPERATURE, NuxtUiColor> = {
  chaud: 'error',
  tiede: 'info'
}

/** Donne la couleur d'une température à partir de son libellé. */
export const COULEURS_TEMPERATURE = Object.fromEntries(
  Object.entries(COULEURS_PAR_TEMPERATURE).map(([code, couleur]) => [LIBELLES_TEMPERATURE[code as keyof typeof LIBELLES_TEMPERATURE], couleur])
) as Record<Temperature, NuxtUiColor>

// Donne la couleur de chaque état d'un positionnement.
const COULEURS_PAR_ETAT: Record<keyof typeof LIBELLES_ETAT_POSITIONNEMENT, NuxtUiColor> = {
  positionne: 'primary',
  presente: 'info',
  retenu: 'success',
  ecarte: 'error',
  retire: 'neutral'
}

// Les états suivent l'ordre du cycle et servent de catégories à ListePersonnes.
export const ETATS_POSITIONNEMENT: CategoriePersonne[] = Object.entries(COULEURS_PAR_ETAT).map(([code, color]) => ({
  label: LIBELLES_ETAT_POSITIONNEMENT[code as keyof typeof LIBELLES_ETAT_POSITIONNEMENT],
  color
}))

// Donne la couleur de chaque issue d'une sollicitation.
const COULEURS_PAR_ISSUE: Record<keyof typeof LIBELLES_ISSUE_SOLLICITATION, NuxtUiColor> = {
  presente: 'info',
  retenu: 'success',
  ecarte_client: 'error',
  indisponible: 'warning',
  sans_reponse_profil: 'warning',
  sans_retour_client: 'warning'
}

/** Renvoie la couleur de l'issue d'une sollicitation ; sans issue, la sollicitation est en cours et reste neutre. */
export const couleurIssue = (issue?: keyof typeof LIBELLES_ISSUE_SOLLICITATION): NuxtUiColor =>
  issue ? COULEURS_PAR_ISSUE[issue] : 'neutral'
