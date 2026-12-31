/**
 * Ce fichier valide les champs du formulaire d'une opportunité, communs à la création et à la modification.
 *
 * Les codes acceptés viennent des listes de shared/utils/opportunites.ts.
 */

import * as z from 'zod'

export const schemaOpportunite = z.object({
  titre: z.string().trim().min(1).max(255),
  source: z.enum(codesDe(LIBELLES_SOURCE)).optional(),
  typeMission: z.string().trim().max(50).optional(),
  niveauRecherche: z.enum(codesDe(LIBELLES_NIVEAU)).optional(),
  apporteurId: z.string().regex(/^\d+$/),
  // Le formulaire envoie null quand le champ a été vidé.
  moteurId: z.string().regex(/^\d+$/).nullish().or(z.literal('')),
  clientFinal: z.string().trim().max(255).optional(),
  clientFinalSecteur: z.string().trim().max(150).optional(),
  clientFinalTaille: z.string().trim().max(50).optional(),
  ville: z.string().trim().max(100).optional(),
  mode: z.enum(codesDe(LIBELLES_MODE)).optional(),
  temperature: z.enum(codesDe(LIBELLES_TEMPERATURE)).optional(),
  tjmAnnonce: z.number().nonnegative().optional(),
  tjmClient: z.number().nonnegative().optional(),
  dureeAnnonceeMois: z.number().positive().optional(),
  charge: z.string().trim().max(50).optional(),
  timing: z.enum(codesDe(LIBELLES_TIMING)).optional(),
  modeCandidature: z.enum(codesDe(LIBELLES_MODE_CANDIDATURE)).optional(),
  modeCandidaturePrecision: z.string().trim().max(255).optional(),
  niveauDiffusion: z.enum(codesDe(LIBELLES_NIVEAU_DIFFUSION)).default('reseau_perso'),
  lienAnnonceExterieure: z.url().refine(url => url.startsWith('https://'), 'Le lien doit commencer par https://').optional(),
  dateSignal: z.iso.date(),
  technologies: z.array(z.string().trim().min(1).max(100)).max(30).default([]),
  technologiePrincipale: z.string().trim().min(1).max(100).optional()
}).refine(data => !data.technologiePrincipale || data.technologies.includes(data.technologiePrincipale), {
  path: ['technologiePrincipale'],
  message: 'La technologie principale doit faire partie des technologies choisies.'
})
  // En interne strict, une opportunité ne s'ouvre jamais à l'extérieur : son lien d'annonce est donc effacé.
  .transform(data => data.niveauDiffusion === 'interne_strict' ? { ...data, lienAnnonceExterieure: undefined } : data)
