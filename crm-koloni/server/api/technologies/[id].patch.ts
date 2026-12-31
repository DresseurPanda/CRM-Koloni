// Modifie le nom ou la famille d'une technologie (EF-19).
// Seuls les champs envoyés changent ; familleId à null retire la technologie de sa famille.
// Droits  : tout membre connecté.
// Erreurs : 400 donnée invalide ou famille introuvable, 401 non connecté, 404 technologie introuvable,
//           409 nom déjà utilisé.
import * as z from 'zod'

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

const schema = z.object({
  nom: z.string().trim().min(1).max(100).optional(),
  familleId: z.string().regex(/^\d+$/).nullish()
}).refine(corps => corps.nom !== undefined || corps.familleId !== undefined, {
  message: 'Rien à modifier'
})

export default defineEventHandler(async (event) => {
  await exigerSession(event)
  const { id } = await getValidatedRouterParams(event, params.parse)
  const corps = await lireCorps(event, schema)
  const sql = useDb(event)

  // Les clés sont les noms des colonnes en base, d'où famille_id.
  const champs: Record<string, unknown> = {}
  if (corps.nom !== undefined) champs.nom = corps.nom
  if (corps.familleId !== undefined) champs.famille_id = corps.familleId

  try {
    const [modifiee] = await sql<{ id: string }[]>`
      UPDATE technologie
      SET ${sql(champs, ...Object.keys(champs))}
      WHERE id = ${id}
      RETURNING id::text
    `
    if (!modifiee) {
      throw createError({ statusCode: 404, statusMessage: 'Technologie introuvable' })
    }
    return modifiee
  } catch (error) {
    throw erreurSql(error)
  }
})
