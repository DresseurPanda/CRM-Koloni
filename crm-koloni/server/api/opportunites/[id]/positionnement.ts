import * as z from 'zod'

const paramsSchema = z.object({
  id: z.string().regex(/^\d+$/)
})

export default defineEventHandler(async (event) => {
  const session = await exigerSession(event)
  const membreId = session.user?.id

  if (!membreId) {
    throw createError({ statusCode: 401, statusMessage: 'Utilisateur non identifié dans la session' })
  }

  const { id: opportuniteId } = await getValidatedRouterParams(event, paramsSchema.parse)
  const method = getMethod(event)
  const sql = useDb(event)

  if (method === 'POST') {
    await exigerActionOpportunite(event, opportuniteId, 'sePositionner')
    await sql.begin(async (sql) => {
      await sql`SELECT set_config('app.current_membre_id', ${String(membreId)}, true)`
      // Un positionnement existant n'est repris que si le membre s'était désisté :
      // présenté, retenu ou écarté relèvent de l'apporteur ou du moteur et ne sont jamais écrasés
      const [positionnement] = await sql`
        INSERT INTO positionnement (opportunite_id, membre_id, etat, date_positionnement)
        VALUES (${opportuniteId}, ${membreId}, 'positionne', NOW())
        ON CONFLICT (membre_id, opportunite_id)
        DO UPDATE SET etat = 'positionne', date_positionnement = NOW()
        WHERE positionnement.etat = 'retire'
        RETURNING id
      `
      if (!positionnement) {
        throw createError({ statusCode: 409, statusMessage: 'Vous avez déjà un positionnement sur cette opportunité' })
      }
    })
    return { success: true }
  }

  if (method === 'DELETE') {
    await sql.begin(async (sql) => {
      await sql`SELECT set_config('app.current_membre_id', ${String(membreId)}, true)`
      // Désistement possible tant que le membre est positionné ou présenté ;
      // retenu ou écarté, la décision revient à l'apporteur ou au moteur
      const [positionnement] = await sql<{ etat: string }[]>`
        SELECT etat
        FROM positionnement
        WHERE opportunite_id = ${opportuniteId} AND membre_id = ${membreId}
        FOR UPDATE
      `
      if (!positionnement || positionnement.etat === 'retire') {
        throw createError({ statusCode: 404, statusMessage: 'Vous n\'êtes pas positionné sur cette opportunité' })
      }
      if (positionnement.etat !== 'positionne' && positionnement.etat !== 'presente') {
        throw createError({ statusCode: 409, statusMessage: 'Un positionnement retenu ou écarté ne peut pas être retiré' })
      }
      await sql`
        UPDATE positionnement
        SET etat = 'retire'
        WHERE opportunite_id = ${opportuniteId} AND membre_id = ${membreId}
      `
    })
    return { success: true }
  }

  throw createError({ statusCode: 405, statusMessage: 'Méthode non autorisée' })
})