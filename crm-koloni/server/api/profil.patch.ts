// Modifie le profil du membre connecté (EF-22).
// Seuls les champs envoyés changent ; envoyer null (ou un texte vide) efface un champ facultatif.
// Droits  : tout membre connecté, pour lui-même.
// Erreurs : 400 donnée invalide ou date manquante, 401 non connecté, 404 profil introuvable, 409 mail déjà utilisé.
import * as z from 'zod'
import { DISPONIBILITES_DATEES, LIBELLES_DISPONIBILITE } from '#shared/types/utilisateur'
import type { Disponibilite } from '#shared/types/utilisateur'

const schema = z.object({
  nom: champsMembre.nom.optional(),
  prenom: champsMembre.prenom.optional(),
  mail: champsMembre.mail.optional(),
  telephone: champsMembre.telephone.optional(),
  lien_linkedin: champsMembre.lien_linkedin.optional(),
  ville: champsMembre.ville.optional(),
  disponibilite: z.enum(Object.keys(LIBELLES_DISPONIBILITE) as [Disponibilite, ...Disponibilite[]]).optional(),
  date_disponibilite: champsMembre.date_disponibilite.optional(),
  notes: champsMembre.notes.optional()
}).refine(corps => Object.values(corps).some(valeur => valeur !== undefined), {
  message: 'Rien à modifier'
})

export default defineEventHandler(async (event) => {
  const session = await exigerSession(event)
  const corps = await lireCorps(event, schema)
  const sql = useDb(event)

  const [actuel] = await sql<{
    nom: string
    prenom: string
    mail: string
    disponibilite: Disponibilite
    date_disponibilite: string | null
  }[]>`
    SELECT nom, prenom, mail, disponibilite,
           to_char(date_disponibilite, 'YYYY-MM-DD') AS date_disponibilite
    FROM membre
    WHERE id = ${session.user.id}
  `
  if (!actuel) {
    throw createError({ statusCode: 404, statusMessage: 'Profil introuvable' })
  }

  const disponibilite = corps.disponibilite ?? actuel.disponibilite
  const dateBrute = corps.date_disponibilite !== undefined
    ? corps.date_disponibilite
    : actuel.date_disponibilite
  const dateDisponibilite = DISPONIBILITES_DATEES.includes(disponibilite)
    ? dateBrute
    : null

  if (DISPONIBILITES_DATEES.includes(disponibilite) && !dateDisponibilite) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Une date est obligatoire pour une disponibilité en mission ou à l’écoute'
    })
  }

  const champs: Record<string, unknown> = Object.fromEntries(
    Object.entries(corps).filter(([, valeur]) => valeur !== undefined)
  )
  if (corps.disponibilite !== undefined) champs.date_disponibilite = dateDisponibilite
  // Redéclarer sa disponibilité, même à l'identique, repousse de 30 jours la prochaine demande de confirmation.
  const dispositionDeclaree = corps.disponibilite !== undefined || corps.date_disponibilite !== undefined
  if (dispositionDeclaree) champs.dispo_confirmee_le = new Date()

  try {
    const [modifie] = await sql<{ nom: string, prenom: string, mail: string }[]>`
      UPDATE membre
      SET ${sql(champs, ...Object.keys(champs))}
      WHERE id = ${session.user.id}
      RETURNING nom, prenom, mail
    `

    // La session garde une copie du nom et du mail : sans cette mise à jour, l'application afficherait les anciens.
    await setUserSession(event, {
      user: {
        id: session.user.id,
        nom: modifie!.nom,
        prenom: modifie!.prenom,
        mail: modifie!.mail
      },
      role: session.role
    })

    return { id: session.user.id }
  } catch (error) {
    throw erreurSql(error)
  }
})
