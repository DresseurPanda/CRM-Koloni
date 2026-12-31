/**
 * Ce fichier regroupe les types des membres et de leur disponibilité.
 *
 * Il est partagé par l'application et le serveur.
 */

// Role : définit les deux rôles du CRM, avec les valeurs stockées dans membre.role.
export enum Role {
  admin = 'administrateur',
  membre = 'membre'
}

// Utilisateur : décrit le compte connecté au CRM.
export interface Utilisateur {
  id: string
  nom: string
  prenom: string
  mail: string
  role: Role
}

// Les clés sont les codes stockés dans membre.disponibilite.
export const LIBELLES_DISPONIBILITE = {
  inconnu: 'Inconnue',
  en_recherche: 'En recherche',
  a_l_ecoute: 'À l\'écoute',
  en_mission: 'En mission'
} as const

// Disponibilite : indique la situation d'un membre, visible de tout le collectif ; un compte neuf est à « inconnu ».
export type Disponibilite = keyof typeof LIBELLES_DISPONIBILITE

// Seuls ces états ont une date : la fin de la mission en cours, ou le début de disponibilité d'un membre à l'écoute.
export const DISPONIBILITES_DATEES: Disponibilite[] = ['en_mission', 'a_l_ecoute']

// Compte : décrit une ligne de la liste des comptes, avec ses compteurs d'activité.
export interface Compte {
  id: string
  nom: string
  prenom: string
  mail: string
  telephone?: string
  ville?: string
  role: Role
  disponibilite: Disponibilite
  dateDisponibilite?: string // AAAA-MM-JJ, uniquement pour un état de DISPONIBILITES_DATEES
  actif: boolean
  dateCreation: string
  nbOpportunitesApportees: number
  nbOpportunitesMoteur: number
  nbPositionnements: number
  nbMissionsSignees: number
}

// CompteDetail : décrit la fiche complète d'un membre, pour le formulaire de modification.
export interface CompteDetail {
  id: string
  nom: string
  prenom: string
  mail: string
  telephone?: string
  lienLinkedin?: string
  notes?: string
  role: Role
  ville?: string
  disponibilite: Disponibilite
  dateDisponibilite?: string
  actif: boolean
}

// ProfilMembre : décrit la fiche du membre connecté, telle qu'il la voit sur sa page « Mon profil ».
export interface ProfilMembre {
  id: string
  nom: string
  prenom: string
  mail: string
  telephone?: string
  lienLinkedin?: string
  ville?: string
  disponibilite: Disponibilite
  dateDisponibilite?: string
  dispoConfirmeeLe?: string
  notes?: string
  disponibiliteAConfirmer: boolean
}

// CompteursComptes : regroupe les totaux affichés en tête de la page des comptes.
export interface CompteursComptes {
  actifs: number
  desactives: number
  administrateurs: number
  // Les totaux par disponibilité ne comptent que les membres actifs.
  inconnu: number
  enRecherche: number
  aLEcoute: number
  enMission: number
}
