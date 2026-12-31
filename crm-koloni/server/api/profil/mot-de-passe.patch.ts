// Change le mot de passe du membre connecté, après vérification de l'actuel (EF-01).
// Droits  : tout membre connecté, pour lui-même.
// Erreurs : 400 donnée invalide ou mot de passe actuel incorrect, 401 non connecté.
import * as z from 'zod'

const schema = z.object({
  actuel: z.string().min(1).max(200),
  nouveau: motDePasse
}).refine(corps => corps.nouveau !== corps.actuel, {
  message: 'Le nouveau mot de passe doit être différent de l\'actuel'
})

export default defineEventHandler(async (event) => {
  const session = await exigerSession(event)
  const { actuel, nouveau } = await lireCorps(event, schema)
  const sql = useDb(event)

  const [membre] = await sql<{ mot_de_passe_hash: string | null }[]>`
    SELECT mot_de_passe_hash FROM membre WHERE id = ${session.user.id}
  `
  // Le refus est un 400 et non un 401 : l'interface prend un 401 pour une session expirée et déconnecte le membre.
  if (!membre?.mot_de_passe_hash || !await verifyPassword(membre.mot_de_passe_hash, actuel)) {
    throw createError({ statusCode: 400, statusMessage: 'Mot de passe actuel incorrect' })
  }

  const hash = await hashPassword(nouveau)
  try {
    await sql`UPDATE membre SET mot_de_passe_hash = ${hash} WHERE id = ${session.user.id}`
    return { id: session.user.id }
  } catch (error) {
    throw erreurSql(error)
  }
})
