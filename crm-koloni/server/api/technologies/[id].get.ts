// Renvoie la fiche d'une technologie, pour la rattacher à sa famille (EF-19).
// Droits  : tout membre connecté.
// Erreurs : 400 identifiant invalide, 401 non connecté, 404 technologie introuvable.
import * as z from 'zod'
import type { TechnologieDetail } from '#shared/types/referentiels'

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

export default defineEventHandler(async (event): Promise<TechnologieDetail> => {
  await exigerSession(event)
  const { id } = await getValidatedRouterParams(event, params.parse)
  const sql = useDb(event)

  const [technologie] = await sql<{ id: string, nom: string, famille_id: string | null }[]>`
    SELECT id::text, nom, famille_id::text
    FROM technologie
    WHERE id = ${id}
  `
  if (!technologie) {
    throw createError({ statusCode: 404, statusMessage: 'Technologie introuvable' })
  }

  return {
    id: technologie.id,
    nom: technologie.nom,
    familleId: nullEnUndefined(technologie.famille_id)
  }
})
