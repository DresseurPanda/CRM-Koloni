// Désiste le membre connecté : son positionnement passe à « retiré », sans être supprimé (EF-15).
// Le trigger trg_journal_positionnement journalise ce désistement.
// Droits  : tout membre positionné ou présenté, pour lui-même.
// Erreurs : 400 identifiant invalide, 401 non connecté, 404 membre non positionné, 409 membre retenu ou écarté.
import * as z from 'zod'

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, params.parse)
  const session = await exigerSession(event)

  try {
    return await enTransaction(event, session.user.id, async (tx) => {
      // Une fois le membre retenu ou écarté, la décision revient à l'apporteur ou au moteur.
      const [positionnement] = await tx<{ etat: string }[]>`
        SELECT etat
        FROM positionnement
        WHERE opportunite_id = ${id}
          AND membre_id = ${session.user.id}
        FOR UPDATE
      `
      if (!positionnement || positionnement.etat === 'retire') {
        throw createError({ statusCode: 404, statusMessage: 'Vous n\'êtes pas positionné sur cette opportunité' })
      }
      if (positionnement.etat !== 'positionne' && positionnement.etat !== 'presente') {
        throw createError({ statusCode: 409, statusMessage: 'Un positionnement retenu ou écarté ne peut pas être retiré' })
      }

      await tx`
        UPDATE positionnement
        SET etat = 'retire'
        WHERE opportunite_id = ${id}
          AND membre_id = ${session.user.id}
      `

      return { opportuniteId: id, membreId: session.user.id }
    })
  } catch (error) {
    throw erreurSql(error)
  }
})
