/**
 * Ce fichier définit qui peut agir sur une opportunité (EF-03).
 *
 * La fiche renvoie ces droits à la page, qui masque les boutons interdits, et chaque route les revérifie.
 */

import type { H3Event } from 'h3'
import { Role } from '#shared/types/utilisateur'
import { exigerSession } from './auth'

export type ActionOpportunite
  = | 'qualifier'
    | 'sePositionner'
    | 'choisirProfils'
    | 'solliciterProfil'
    | 'changerIssue'
    | 'changerStatut'
    | 'cloturer'
    | 'ajouterNote'
    | 'gererContacts'
    | 'modifier'

export type ActionsAutoriseesOpportunite = Record<ActionOpportunite, boolean>

interface ContexteDroitsOpportunite {
  role: Role
  membreId: string
  apporteurId: string
  moteurId: string | null
  preneurMembreId: string | null
  modeCandidature: string | null
  statut: string
  qualifiee: boolean
  positionne: boolean
}

interface LigneDroitsOpportunite {
  apporteur_id: string
  moteur_id: string | null
  preneur_membre_id: string | null
  mode_candidature: string | null
  statut: string
  qualifiee: boolean
  positionne: boolean
}

/** Indique, pour chaque action, si le membre peut la faire selon son rôle, sa place et l'état de l'opportunité. */
export const calculerActionsAutoriseesOpportunite = ({
  role,
  membreId,
  apporteurId,
  moteurId,
  preneurMembreId,
  modeCandidature,
  statut,
  qualifiee,
  positionne
}: ContexteDroitsOpportunite): ActionsAutoriseesOpportunite => {
  const administrateur = role === Role.admin
  const apporteur = membreId === apporteurId
  const moteur = membreId === moteurId
  const preneur = membreId === preneurMembreId
  // En contact direct avec le recruteur, le membre positionné mène l'échange : il peut donc suivre le statut lui-même.
  const membreAutoriseAChangerStatut = administrateur
    || apporteur
    || moteur
    || (modeCandidature === 'contact_direct_recruteur' && positionne)

  return {
    qualifier: statut === 'signal' && !qualifiee && (administrateur || apporteur),
    sePositionner: statut === 'signal' || statut === 'matching',
    choisirProfils: !administrateur && (apporteur || moteur),
    solliciterProfil: administrateur || moteur,
    changerIssue: administrateur || apporteur || moteur,
    changerStatut: membreAutoriseAChangerStatut,
    cloturer: membreAutoriseAChangerStatut,
    ajouterNote: true,
    gererContacts: administrateur || apporteur || moteur || preneur,
    modifier: administrateur || apporteur || moteur || preneur
  }
}

/**
 * Vérifie que le membre connecté peut faire cette action, puis renvoie sa session.
 * Refuse avec 401 sans connexion, 404 si l'opportunité n'existe pas et 403 si le droit manque.
 */
export const exigerActionOpportunite = async (
  event: H3Event,
  opportuniteId: string,
  action: ActionOpportunite
) => {
  const session = await exigerSession(event)
  const [opportunite] = await useDb(event)<LigneDroitsOpportunite[]>`
    SELECT
      o.apporteur_id::text,
      o.moteur_id::text,
      o.preneur_membre_id::text,
      o.mode_candidature,
      o.statut,
      (o.qualifiee_par_id IS NOT NULL) AS qualifiee,
      EXISTS (
        SELECT 1
        FROM positionnement p
        WHERE p.opportunite_id = o.id
          AND p.membre_id = ${session.user.id}
          AND p.etat <> 'retire'
      ) AS positionne
    FROM opportunite o
    WHERE o.id = ${opportuniteId}
  `

  if (!opportunite) {
    throw createError({ statusCode: 404, statusMessage: 'Opportunité introuvable' })
  }

  const actionsAutorisees = calculerActionsAutoriseesOpportunite({
    role: session.role,
    membreId: session.user.id,
    apporteurId: opportunite.apporteur_id,
    moteurId: opportunite.moteur_id,
    preneurMembreId: opportunite.preneur_membre_id,
    modeCandidature: opportunite.mode_candidature,
    statut: opportunite.statut,
    qualifiee: opportunite.qualifiee,
    positionne: opportunite.positionne
  })

  if (!actionsAutorisees[action]) {
    throw createError({ statusCode: 403, statusMessage: 'Action non autorisée sur cette opportunité' })
  }

  // La session est renvoyée pour que la route connaisse l'auteur de l'écriture sans la relire.
  return session
}
