// Positionnement du membre connecté sur une opportunité en Signal ou Matching, journalisé par le trigger trg_journal_positionnement
import * as z from 'zod'

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, params.parse)
  const session = await exigerActionOpportunite(event, id, 'sePositionner')

  try {
    return await enTransaction(event, session.user.id, async (tx) => {
      // Un positionnement existant n'est repris que si le membre s'était désisté :
      // présenté, retenu ou écarté relèvent de l'apporteur ou du moteur et ne sont jamais écrasés
      const [positionnement] = await tx`
        INSERT INTO positionnement (opportunite_id, membre_id, etat, date_positionnement)
        VALUES (${id}, ${session.user.id}, 'positionne', now())
        ON CONFLICT (membre_id, opportunite_id)
        DO UPDATE SET etat = 'positionne', date_positionnement = now()
        WHERE positionnement.etat = 'retire'
        RETURNING id
      `
      if (!positionnement) {
        throw createError({ statusCode: 409, statusMessage: 'Vous avez déjà un positionnement sur cette opportunité' })
      }

      return { opportuniteId: id, membreId: session.user.id }
    })
  } catch (error) {
    throw erreurSql(error)
  }
})
