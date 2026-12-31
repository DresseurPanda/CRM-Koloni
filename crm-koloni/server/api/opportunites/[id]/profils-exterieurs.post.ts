// Enregistre la sollicitation d'un profil extérieur par le membre connecté, à la date du jour (EF-20).
// La date d'ouverture à l'extérieur n'est pas contrôlée ici : elle est seulement affichée sur la fiche.
// Droits  : moteur ou administrateur.
// Erreurs : 400 donnée invalide ou profil introuvable, 401 non connecté, 403 droit insuffisant,
//           404 opportunité introuvable, 409 profil déjà sollicité.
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
