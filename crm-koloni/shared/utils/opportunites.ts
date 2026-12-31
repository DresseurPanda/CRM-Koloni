/**
 * Ce fichier associe les codes des opportunités, stockés en base sans accent, à leurs libellés français.
 *
 * Il est partagé par l'application et le serveur : les listes déroulantes, la validation zod des routes
 * et la traduction des réponses en sont toutes déduites. Côté code, une valeur s'ajoute ou se renomme ici
 * seulement ; la contrainte CHECK de la base doit suivre.
 */

export const LIBELLES_STATUT = {
  signal: 'Signal',
  matching: 'Matching',
  propose: 'Proposé',
  en_discussion: 'En discussion',
  signe: 'Signé',
  perdu: 'Perdu',
  en_pause: 'En pause'
} as const

export const LIBELLES_TEMPERATURE = {
  chaud: 'Chaud',
  tiede: 'Tiède'
} as const

export const LIBELLES_MODE = {
  teletravail: 'Télétravail',
  hybride: 'Hybride',
  presentiel: 'Présentiel'
} as const

export const LIBELLES_SOURCE = {
  client: 'Client',
  commercial: 'Commercial (ESN)',
  contact: 'Contact'
} as const

export const LIBELLES_NIVEAU = {
  operationnel: 'Opérationnel',
  senior: 'Senior',
  expert: 'Expert'
} as const

export const LIBELLES_TIMING = {
  urgent: 'Urgent',
  moins_1_mois: 'Dans moins d\'un mois',
  plus_1_mois: 'Dans plus d\'un mois'
} as const

export const LIBELLES_MODE_CANDIDATURE = {
  via_apporteur: 'Via l\'apporteur',
  contact_direct_recruteur: 'Contact direct recruteur',
  via_moteur: 'Via le moteur'
} as const

export const LIBELLES_NIVEAU_DIFFUSION = {
  libre: 'Libre',
  reseau_perso: 'Réseau personnel',
  interne_strict: 'Interne strict'
} as const

export const LIBELLES_ETAT_POSITIONNEMENT = {
  positionne: 'Positionné',
  presente: 'Présenté au client',
  retenu: 'Retenu',
  ecarte: 'Écarté',
  retire: 'Retiré'
} as const

// Une sollicitation en cours n'a pas d'issue : cet état n'a donc pas de code ici.
export const LIBELLES_ISSUE_SOLLICITATION = {
  presente: 'Présenté',
  retenu: 'Retenu',
  ecarte_client: 'Écarté par le client',
  indisponible: 'Indisponible',
  sans_reponse_profil: 'Sans réponse du profil',
  sans_retour_client: 'Sans retour du client'
} as const

/** Renvoie les codes d'une liste, au format attendu par z.enum (au moins un élément). */
export const codesDe = <T extends Record<string, string>>(libelles: T) =>
  Object.keys(libelles) as [keyof T & string, ...(keyof T & string)[]]

/** Transforme une liste en options pour USelect ou URadioGroup : le libellé est affiché, le code est envoyé. */
export const optionsDe = <T extends Record<string, string>>(libelles: T) =>
  Object.entries(libelles).map(([value, label]) => ({ label, value: value as keyof T & string }))

/** Convertit AAAA-MM-JJ en JJ/MM/AAAA, suivi de l'heure s'il y en a une ; renvoie un texte vide sans date. */
export function formaterDate(iso?: string | null): string {
  if (!iso) return ''
  const [date, heure] = iso.split('T')
  const jour = date!.split('-').reverse().join('/')
  return heure ? `${jour} à ${heure}` : jour
}
