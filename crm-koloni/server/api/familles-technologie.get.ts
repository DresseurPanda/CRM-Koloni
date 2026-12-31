// Renvoie la liste des familles de technologies, pour choisir celle d'une technologie (EF-19).
// Droits  : tout membre connecté.
// Erreurs : 401 non connecté.
import type { FamilleTechnologie } from '#shared/types/referentiels'

export default defineEventHandler(async (event): Promise<FamilleTechnologie[]> => {
  await exigerSession(event)
  const sql = useDb(event)

  return await sql<FamilleTechnologie[]>`
    SELECT id::text, nom
    FROM famille_technologie
    ORDER BY nom
  `
})
