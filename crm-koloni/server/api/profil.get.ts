// Renvoie la fiche du membre connecté (EF-22).
// La disponibilité est à confirmer si elle n'a jamais été déclarée ou si elle date de plus de 30 jours.
// Droits  : tout membre connecté, pour lui-même.
// Erreurs : 401 non connecté, 404 profil introuvable.
import type { Disponibilite, ProfilMembre, Role } from '#shared/types/utilisateur'

interface LigneProfil {
  id: string
  nom: string
  prenom: string
  mail: string
  telephone: string | null
  lien_linkedin: string | null
  ville: string | null
  disponibilite: Disponibilite
  date_disponibilite: string | null
  dispo_confirmee_le: string | null
  notes: string | null
  disponibilite_a_confirmer: boolean
  role: Role
}

export default defineEventHandler(async (event): Promise<ProfilMembre> => {
  const session = await exigerSession(event)
  const sql = useDb(event)

  const [m] = await sql<LigneProfil[]>`
    SELECT
      id::text, nom, prenom, mail, telephone, lien_linkedin, ville, disponibilite,
      to_char(date_disponibilite, 'YYYY-MM-DD') AS date_disponibilite,
      to_char(dispo_confirmee_le, 'YYYY-MM-DD') AS dispo_confirmee_le,
      notes, role,
      (dispo_confirmee_le IS NULL OR dispo_confirmee_le < CURRENT_DATE - 30) AS disponibilite_a_confirmer
    FROM membre_resume
    WHERE id = ${session.user.id}
  `

  if (!m) {
    throw createError({ statusCode: 404, statusMessage: 'Profil introuvable' })
  }

  return {
    id: m.id,
    nom: m.nom,
    prenom: m.prenom,
    mail: m.mail,
    telephone: nullEnUndefined(m.telephone),
    lienLinkedin: nullEnUndefined(m.lien_linkedin),
    ville: nullEnUndefined(m.ville),
    disponibilite: m.disponibilite,
    dateDisponibilite: nullEnUndefined(m.date_disponibilite),
    dispoConfirmeeLe: nullEnUndefined(m.dispo_confirmee_le),
    notes: nullEnUndefined(m.notes),
    disponibiliteAConfirmer: m.disponibilite_a_confirmer
  }
})
