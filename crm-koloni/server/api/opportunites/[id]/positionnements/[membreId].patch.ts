// Présente un membre positionné au client, ou annule cette présentation (EF-16).
// Une présentation fait passer une opportunité en Signal ou en Matching au statut Proposé.
// Droits  : apporteur ou moteur, mais pas l'administrateur.
// Erreurs : 400 donnée invalide ou opportunité non qualifiée, 401 non connecté, 403 droit insuffisant,
//           404 opportunité ou positionnement introuvable, 409 membre désisté, retenu ou écarté.
import * as z from 'zod'

const paramsSchema = z.object({
  id: z.string().regex(/^\d+$/),
  membreId: z.string().regex(/^\d+$/)
})

const bodySchema = z.object({
  etat: z.enum(['positionne', 'presente'])
})

export default defineEventHandler(async (event) => {
  const { id, membreId } = await getValidatedRouterParams(event, paramsSchema.parse)
  const { etat } = await readValidatedBody(event, bodySchema.parse)
  const session = await exigerSession(event)

  try {
    return await enTransaction(event, session.user.id, async (tx) => {
      const [opportunite] = await tx<{
        id: string
        statut: string
        apporteur_id: string
        moteur_id: string | null
      }[]>`
        SELECT id::text, statut, apporteur_id::text, moteur_id::text
        FROM opportunite
        WHERE id = ${id}
        FOR UPDATE
      `

      if (!opportunite) {
        throw createError({ statusCode: 404, statusMessage: 'Opportunité introuvable' })
      }

      const estPorteur
        = opportunite.apporteur_id === String(session.user.id)
          || (opportunite.moteur_id !== null && opportunite.moteur_id === String(session.user.id))

      if (!estPorteur) {
        throw createError({
          statusCode: 403,
          statusMessage: 'Seuls l\'apporteur ou le moteur peuvent modifier les profils présentés'
        })
      }

      const [positionnement] = await tx<{ id: string, etat: string }[]>`
        SELECT id::text, etat
        FROM positionnement
        WHERE opportunite_id = ${id} AND membre_id = ${membreId}
        FOR UPDATE
      `

      if (!positionnement) {
        throw createError({ statusCode: 404, statusMessage: 'Positionnement introuvable' })
      }

      if (positionnement.etat === 'retire') {
        throw createError({
          statusCode: 409,
          statusMessage: 'Impossible de modifier un positionnement retiré'
        })
      }

      // Retenu et écarté sont des décisions finales : présenter le membre ne doit pas les effacer.
      if (positionnement.etat !== 'positionne' && positionnement.etat !== 'presente') {
        throw createError({
          statusCode: 409,
          statusMessage: 'Impossible de modifier un positionnement retenu ou écarté'
        })
      }

      await tx`
        UPDATE positionnement
        SET etat = ${etat}
        WHERE opportunite_id = ${id} AND membre_id = ${membreId}
      `

      if (etat === 'presente' && ['signal', 'matching'].includes(opportunite.statut)) {
        await tx`
          UPDATE opportunite
          SET statut = 'propose'
          WHERE id = ${id}
        `
      }

      return {
        opportuniteId: id,
        membreId,
        etat,
        libelleEtat: libelleEtatPositionnement(etat)
      }
    })
  } catch (error) {
    console.error('ERREUR PATCH POSITIONNEMENT:', error)
    throw erreurSql(error)
  }
})
