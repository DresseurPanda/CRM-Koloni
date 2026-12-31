// Change le statut d'une opportunité, et la clôture pour Signé et Perdu (EF-07, EF-11).
// Les transitions sont libres ; le trigger trg_opportunite_historique_statut les historise (EF-08).
// Signé exige un preneur, son TJM, le nombre de jours et la date de clôture, écrits en même temps que le statut.
// Droits  : apporteur, moteur ou administrateur ; membre positionné si le recruteur se contacte en direct.
// Erreurs : 400 donnée invalide ou preneur non autorisé, 401 non connecté, 403 droit insuffisant,
//           404 opportunité introuvable, 409 statut déjà en place ou opportunité non qualifiée.
import * as z from 'zod'

// Une opportunité non qualifiée ne peut prendre que ces statuts.
const STATUTS_SANS_QUALIFICATION = ['signal', 'perdu', 'en_pause']

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

const schema = z.object({
  statut: z.enum(codesDe(LIBELLES_STATUT)),
  raisonPerte: z.string().trim().min(1).optional(),
  dateRelance: z.iso.date().optional(),
  // Pour Perdu, dateCloture est facultative et vaut la date du jour par défaut.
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
    // Cette égalité est vraie quand les deux preneurs sont fournis, ou quand aucun ne l'est.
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
      // FOR UPDATE verrouille la ligne : deux changements simultanés ne peuvent pas partir du même statut.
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

      if (donnees.statut === 'signe') {
        // Le preneur est un membre positionné et non désisté, ou un profil extérieur sollicité sur cette opportunité.
        const [autorise] = donnees.preneurMembreId
          ? await tx`SELECT 1 FROM positionnement WHERE opportunite_id = ${id} AND membre_id = ${donnees.preneurMembreId} AND etat <> 'retire'`
          : await tx`SELECT 1 FROM profil_exterieur_opportunite WHERE opportunite_id = ${id} AND profil_exterieur_id = ${donnees.preneurProfilExterieurId ?? null}`
        if (!autorise) {
          throw createError({ statusCode: 400, statusMessage: 'Le preneur doit être un membre positionné ou un profil extérieur sollicité sur cette opportunité' })
        }
      }

      // Les autres statuts gardent le preneur, son TJM et le nombre de jours :
      // ils resserviront si une opportunité rouverte est signée à nouveau.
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
