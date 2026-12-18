// Changement de statut d'une opportunité : transitions libres, historisées par le trigger trg_opportunite_historique_statut
// Signé et Perdu sont des clôtures : la date de clôture envoyée remplace la date du jour. Signé exige en plus un preneur,
// son TJM et le nombre de jours, écrits avec le statut (la base vérifie chk_opp_signe_complet à la fin de l'UPDATE).
import * as z from 'zod'

// Seuls statuts qu'une opportunité non qualifiée peut prendre
const STATUTS_SANS_QUALIFICATION = ['signal', 'perdu', 'en_pause']

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

const schema = z.object({
  statut: z.enum(codesDe(LIBELLES_STATUT)),
  raisonPerte: z.string().trim().min(1).optional(),
  dateRelance: z.iso.date().optional(),
  // Clôture : un seul preneur, membre ou profil extérieur ; dateCloture facultative pour Perdu (date du jour par défaut)
  preneurMembreId: z.string().regex(/^\d+$/).optional(),
  preneurProfilExterieurId: z.string().regex(/^\d+$/).optional(),
  tjmPreneur: z.number().positive().max(999999.99).optional(),
  nombreJours: z.number().int().min(1).optional(),
  dateCloture: z.iso.date().optional()
}).superRefine((donnees, contexte) => {
  if (donnees.statut === 'perdu' && !donnees.raisonPerte) {
    contexte.addIssue({
      code: 'custom',
      path: ['raisonPerte'],
      message: 'La raison de la perte est obligatoire'
    })
  }
  if (donnees.statut === 'en_pause' && !donnees.dateRelance) {
    contexte.addIssue({
      code: 'custom',
      path: ['dateRelance'],
      message: 'La date de relance est obligatoire pour une opportunité en pause'
    })
  }
  if (donnees.statut === 'signe') {
    const manque = (champ: string, message: string) => contexte.addIssue({ code: 'custom', path: [champ], message })
    // Ni les deux, ni aucun
    if (!donnees.preneurMembreId === !donnees.preneurProfilExterieurId) {
      manque('preneurMembreId', 'Indiquer un seul preneur : un membre ou un profil extérieur')
    }
    if (donnees.tjmPreneur === undefined) manque('tjmPreneur', 'Le TJM preneur est obligatoire')
    if (donnees.nombreJours === undefined) manque('nombreJours', 'Le nombre de jours est obligatoire')
    if (!donnees.dateCloture) manque('dateCloture', 'La date de clôture est obligatoire')
  }
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, params.parse)
  const session = await exigerActionOpportunite(event, id, 'changerStatut')
  const donnees = await lireCorps(event, schema)

  try {
    return await enTransaction(event, session.user.id, async (tx) => {
      // FOR UPDATE : deux changements simultanés ne peuvent pas partir du même statut
      const [opportunite] = await tx<{ statut: string, qualifiee: boolean }[]>`
        SELECT statut, (qualifiee_par_id IS NOT NULL) AS qualifiee
        FROM opportunite
        WHERE id = ${id}
        FOR UPDATE
      `
      if (!opportunite) {
        throw createError({ statusCode: 404, statusMessage: 'Opportunité introuvable' })
      }

      if (opportunite.statut === donnees.statut) {
        throw createError({ statusCode: 409, statusMessage: 'Cette opportunité possède déjà ce statut' })
      }

      if (!opportunite.qualifiee && !STATUTS_SANS_QUALIFICATION.includes(donnees.statut)) {
        throw createError({ statusCode: 409, statusMessage: 'Une opportunité non qualifiée ne peut être qu\'en Signal, Perdu ou En pause' })
      }

      // Le preneur doit être un membre positionné (non désisté) ou un profil extérieur sollicité sur cette opportunité
      if (donnees.statut === 'signe') {
        const [autorise] = donnees.preneurMembreId
          ? await tx`SELECT 1 FROM positionnement WHERE opportunite_id = ${id} AND membre_id = ${donnees.preneurMembreId} AND etat <> 'retire'`
          : await tx`SELECT 1 FROM profil_exterieur_opportunite WHERE opportunite_id = ${id} AND profil_exterieur_id = ${donnees.preneurProfilExterieurId ?? null}`
        if (!autorise) {
          throw createError({ statusCode: 400, statusMessage: 'Le preneur doit être un membre positionné ou un profil extérieur sollicité sur cette opportunité' })
        }
      }

      // Seul Signé écrit les champs de clôture ; les autres statuts les laissent, pour la prochaine signature d'une opportunité rouverte
      const champsSignature = donnees.statut === 'signe'
        ? tx`preneur_membre_id = ${donnees.preneurMembreId ?? null},
            preneur_profil_exterieur_id = ${donnees.preneurProfilExterieurId ?? null},
            tjm_preneur = ${donnees.tjmPreneur ?? null},
            nombre_jours = ${donnees.nombreJours ?? null},`
        : tx``

      await tx`
        UPDATE opportunite
        SET statut = ${donnees.statut},
            ${champsSignature}
            raison_perte = ${donnees.statut === 'perdu' ? donnees.raisonPerte ?? null : null},
            date_relance = ${donnees.statut === 'en_pause' ? donnees.dateRelance ?? null : null}::date,
            date_cloture = CASE
              WHEN ${donnees.statut}::text IN ('signe', 'perdu') THEN COALESCE(${donnees.dateCloture ?? null}::date, CURRENT_DATE)
              ELSE NULL
            END
        WHERE id = ${id}
      `

      return { id, statut: libelleStatut(donnees.statut) }
    })
  } catch (error) {
    throw erreurSql(error)
  }
})
