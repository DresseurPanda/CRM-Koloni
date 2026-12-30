// Sollicitation d'un profil extérieur pour une opportunité, par son moteur ou un administrateur
// Le membre connecté est celui qui sollicite, à la date du jour ; l'issue reste vide tant que la sollicitation est en cours.
import * as z from 'zod'

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

const schema = z.object({
  profilId: z.string().regex(/^\d+$/)
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, params.parse)
  const session = await exigerActionOpportunite(event, id, 'solliciterProfil')
  const { profilId } = await lireCorps(event, schema)

  try {
    await enTransaction(event, session.user.id, tx => tx`
      INSERT INTO profil_exterieur_opportunite (profil_exterieur_id, opportunite_id, sollicite_par_id)
      VALUES (${profilId}, ${id}, ${session.user.id})
    `)
    setResponseStatus(event, 201)
    return { opportuniteId: id, profilId }
  } catch (error) {
    throw erreurSql(error)
  }
})
