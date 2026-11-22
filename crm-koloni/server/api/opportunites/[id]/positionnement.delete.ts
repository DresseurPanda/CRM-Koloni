// Désistement du membre connecté : son positionnement passe à « retiré » (jamais supprimé), journalisé par le trigger trg_journal_positionnement
import * as z from 'zod'

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, params.parse)
  const session = await exigerSession(event)

  try {
    return await enTransaction(event, session.user.id, async (tx) => {
      // Désistement possible tant que le membre est positionné ou présenté ;
      // retenu ou écarté, la décision revient à l'apporteur ou au moteur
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
