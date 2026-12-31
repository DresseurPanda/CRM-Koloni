/**
 * Ce fichier regroupe les règles de validation d'un membre, communes aux comptes et au profil.
 *
 * Ces règles reprennent celles de la table membre : la base reste la dernière barrière.
 */

import * as z from 'zod'
import { DISPONIBILITES_DATEES, LIBELLES_DISPONIBILITE, Role } from '#shared/types/utilisateur'
import type { Disponibilite } from '#shared/types/utilisateur'

/** Remplace un texte vide par null, pour qu'un champ vidé dans un formulaire efface la valeur en base. */
const videEnNull = (valeur: unknown) =>
  typeof valeur === 'string' && valeur.trim() === '' ? null : valeur

const facultatif = <T extends z.ZodType>(schema: T) => z.preprocess(videEnNull, schema.nullable())

export const champsMembre = {
  nom: z.string().trim().min(1).max(100),
  prenom: z.string().trim().min(1).max(100),
  mail: z.email().max(255).transform(mail => mail.toLowerCase()),
  telephone: facultatif(z.string().trim().max(30)),
  lien_linkedin: facultatif(z.string().trim().max(255).regex(/^https:\/\/([\w-]+\.)*linkedin\.com\/\S*$/i, 'Lien LinkedIn invalide')),
  notes: facultatif(z.string().trim().max(5000)),
  role: z.enum(Role),
  ville: facultatif(z.string().trim().max(100)),
  disponibilite: z.enum(Object.keys(LIBELLES_DISPONIBILITE) as [Disponibilite, ...Disponibilite[]]),
  date_disponibilite: facultatif(z.iso.date())
}

export const motDePasse = z.string().min(8).max(200)

/**
 * Renvoie la date à enregistrer, ou null si l'état n'en porte pas.
 * La base (chk_membre_date_disponibilite) n'accepte une date qu'en mission ou à l'écoute.
 */
export const dateDisponibiliteAutorisee = (disponibilite: Disponibilite, date: string | null | undefined) =>
  DISPONIBILITES_DATEES.includes(disponibilite) ? (date ?? null) : null
