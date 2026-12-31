/**
 * Ce fichier lit et valide le corps des requêtes.
 *
 * Il remplace readValidatedBody de h3, qui renvoie toujours « Validation Error » : ici, le message
 * de la première règle non respectée devient le statusMessage, que les pages affichent tel quel.
 */

import * as z from 'zod'
import type { H3Event } from 'h3'

// Les règles sans message propre affichent ainsi le message par défaut de zod en français (« Trop petit : … »).
z.config(z.locales.fr())

/**
 * Lit le corps d'une requête et le valide avec un schéma zod, ou refuse avec 400.
 * S'appelle dans une route : `const corps = await lireCorps(event, schema)`.
 */
export async function lireCorps<Schema extends z.ZodType>(event: H3Event, schema: Schema): Promise<z.output<Schema>> {
  const resultat = schema.safeParse(await readBody(event))
  if (resultat.success) return resultat.data

  const [probleme] = resultat.error.issues
  // Le message d'un refine se suffit ; les autres sont précédés du champ concerné.
  const message = !probleme
    ? 'Données invalides.'
    : probleme.code === 'custom' || probleme.path.length === 0
      ? probleme.message
      : `${probleme.path.join('.')} : ${probleme.message}`
  throw createError({ statusCode: 400, statusMessage: message })
}
