// Réinitialise le mot de passe d'un autre membre, par exemple après un oubli (EF-02).
// Droits  : administrateur.
// Erreurs : 400 donnée invalide, 401 non connecté, 403 droit insuffisant, 404 compte introuvable,
//           409 compte de l'administrateur lui-même.
import * as z from 'zod'

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

const schema = z.object({
  password: motDePasse
})

export default defineEventHandler(async (event) => {
  const session = await exigerAdmin(event)
  const { id } = await getValidatedRouterParams(event, params.parse)
  const { password } = await lireCorps(event, schema)

  // Pour son propre compte, l'administrateur doit donner son mot de passe actuel, comme tout membre.
  if (BigInt(id) === BigInt(session.user.id)) {
    throw createError({ statusCode: 409, statusMessage: 'Changez votre propre mot de passe depuis « Mon profil »' })
  }

  const sql = useDb(event)
  const hash = await hashPassword(password)
  try {
    const [modifie] = await sql<{ id: string }[]>`
      UPDATE membre SET mot_de_passe_hash = ${hash} WHERE id = ${id} RETURNING id::text
    `
    if (!modifie) throw createError({ statusCode: 404, statusMessage: 'Compte introuvable' })
    return modifie
  } catch (error) {
    throw erreurSql(error)
  }
})
