// Positionne le membre connecté sur une opportunité en Signal ou en Matching (EF-15).
// Le trigger trg_journal_positionnement journalise ce positionnement.
// Droits  : tout membre connecté, pour lui-même.
// Erreurs : 400 identifiant invalide, 401 non connecté, 403 autre statut que Signal ou Matching,
//           404 opportunité introuvable, 409 membre déjà positionné.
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
      // les états présenté, retenu et écarté relèvent de l'apporteur ou du moteur et ne sont jamais écrasés.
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
