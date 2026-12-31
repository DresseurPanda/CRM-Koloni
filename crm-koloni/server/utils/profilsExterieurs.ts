/**
 * Ce fichier regroupe la validation et les écritures partagées par les routes des profils extérieurs.
 *
 * Les règles suivent celles de la table profil_exterieur. Un champ facultatif vide devient NULL.
 */

import * as z from 'zod'
import type postgres from 'postgres'
import type { ObjetCree } from '#shared/types/referentiels'

export const identifiantProfilExterieur = z.object({
  id: z.string().regex(/^\d+$/)
})

const texteFacultatif = (longueurMax: number) =>
  z.string().trim().max(longueurMax).transform(texte => texte === '' ? null : texte).nullish()

export const champsProfilExterieur = z.object({
  prenom: z.string().trim().min(1).max(100),
  nom: z.string().trim().min(1).max(100),
  moyenContact: z.string().trim().min(1, 'Le moyen de contact est obligatoire').max(255),
  lienLinkedin: z.string().trim().max(255).transform(texte => texte === '' ? null : texte)
    .pipe(z.string().regex(/^https:\/\/.*linkedin\.com\//, 'Lien LinkedIn invalide').nullable()).nullish(),
  niveau: z.enum(codesDe(LIBELLES_NIVEAU)).nullish(),
  experiencesCles: texteFacultatif(5000),
  ville: texteFacultatif(100),
  disponibilite: texteFacultatif(100),
  // Le maximum est celui de la colonne, de type NUMERIC(8,2).
  tjm: z.number().nonnegative().max(999999.99).nullish(),
  // On envoie des noms et non des identifiants, car une technologie inconnue est créée.
  technologies: z.array(z.string().trim().min(1).max(100)).max(30)
})

/**
 * Rattache des technologies à un profil, en créant celles qui n'existent pas encore.
 * Renvoie les technologies créées, pour que la page propose de les compléter.
 */
export const ajouterTechnologiesProfil = async (tx: postgres.TransactionSql, profilId: string, noms: string[]) => {
  const creees: ObjetCree[] = []
  const uniques = [...new Map(noms.map(nom => [nom.toLocaleLowerCase('fr'), nom])).values()]

  for (const nom of uniques) {
    // xmax est une colonne système de PostgreSQL : elle vaut 0 sur une ligne tout juste insérée.
    const [technologie] = await tx<{ id: string, nom: string, est_nouvelle: boolean }[]>`
      INSERT INTO technologie (nom) VALUES (${nom})
      ON CONFLICT (lower(btrim(nom))) DO UPDATE SET nom = technologie.nom
      RETURNING id::text, nom, (xmax = 0) AS est_nouvelle
    `
    if (technologie!.est_nouvelle) creees.push({ id: technologie!.id, nom: technologie!.nom })
    await tx`
      INSERT INTO profil_exterieur_technologie (profil_exterieur_id, technologie_id)
      VALUES (${profilId}, ${technologie!.id})
      ON CONFLICT DO NOTHING
    `
  }

  return creees
}
