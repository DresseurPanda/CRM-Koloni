// Changement de l'issue d'une sollicitation, par l'apporteur, le moteur ou un administrateur
// Une issue à null remet la sollicitation en cours ; chaque changement est journalisé par trg_journal_sollicitation.
import * as z from 'zod'

const params = z.object({
  id: z.string().regex(/^\d+$/),
  profilId: z.string().regex(/^\d+$/)
})

const schema = z.object({
  issue: z.enum(codesDe(LIBELLES_ISSUE_SOLLICITATION)).nullable()
})

export default defineEventHandler(async (event) => {
  const { id, profilId } = await getValidatedRouterParams(event, params.parse)
  const session = await exigerActionOpportunite(event, id, 'changerIssue')
  const { issue } = await lireCorps(event, schema)

  try {
    return await enTransaction(event, session.user.id, async (tx) => {
      const [modifiee] = await tx`
        UPDATE profil_exterieur_opportunite
        SET issue = ${issue}
        WHERE opportunite_id = ${id} AND profil_exterieur_id = ${profilId}
        RETURNING issue
      `
      if (!modifiee) {
        throw createError({ statusCode: 404, statusMessage: 'Ce profil n\'a pas été sollicité sur cette opportunité' })
      }

      return { opportuniteId: id, profilId, issue }
    })
  } catch (error) {
    throw erreurSql(error)
  }
})
