// Modification d'une opportunité : remplace les champs du formulaire de création (même schéma),
// donc un champ absent du corps est vidé. Le statut, la qualification, les contacts, les notes
// et les positionnements ont leurs propres routes et ne sont pas touchés ici.
import * as z from 'zod'
import { Role } from '#shared/types/utilisateur'
import type { ObjetCree } from '#shared/types/referentiels'
import { schemaOpportunite } from '~~/server/utils/schemaOpportunite'

const params = z.object({
  id: z.string().regex(/^\d+$/)
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, params.parse)
  // Vérifie le droit « modifier » (404 si l'opportunité n'existe pas, 403 sinon) et renvoie la session
  const session = await exigerActionOpportunite(event, id, 'modifier')
  const body = await lireCorps(event, schemaOpportunite)
  const sql = useDb(event)

  const [actuelle] = await sql<{ apporteur_id: string, moteur_id: string | null }[]>`
    SELECT apporteur_id::text, moteur_id::text FROM opportunite WHERE id = ${id}
  `

  // Changer d'apporteur déplace des droits (l'apporteur peut qualifier) : réservé à l'administrateur
  // et à l'apporteur actuel, pas au moteur
  if (body.apporteurId !== actuelle!.apporteur_id) {
    const peutChanger = session.role === Role.admin || session.user.id === actuelle!.apporteur_id
    if (!peutChanger) {
      throw createError({ statusCode: 403, statusMessage: 'Seuls l’apporteur et un administrateur peuvent changer l’apporteur.' })
    }
    const [membre] = await sql<{ id: string }[]>`
      SELECT id::text FROM membre WHERE id = ${body.apporteurId} AND actif = TRUE
    `
    if (!membre) {
      throw createError({ statusCode: 400, statusMessage: 'L’apporteur sélectionné est introuvable ou inactif.' })
    }
  }

  // Un moteur devenu inactif reste accepté tant qu'on ne le change pas : on ne contrôle que le nouveau choix
  const moteurId = body.moteurId || null
  if (moteurId && moteurId !== actuelle!.moteur_id) {
    const [moteur] = await sql<{ id: string }[]>`
      SELECT id::text FROM membre WHERE id = ${moteurId} AND actif = TRUE
    `
    if (!moteur) {
      throw createError({ statusCode: 400, statusMessage: 'Le moteur sélectionné est introuvable ou inactif.' })
    }
  }

  // En interne strict, une opportunité n'a jamais de lien d'annonce extérieure
  const lienAnnonce = body.niveauDiffusion === 'interne_strict' ? null : (body.lienAnnonceExterieure ?? null)

  // Entreprise ou technologie créée par cette modification : renvoyée pour que la page propose de la compléter
  const objetsCrees: { entreprises: ObjetCree[], technologies: ObjetCree[] } = { entreprises: [], technologies: [] }

  // enTransaction transmet l'auteur à la base
  await enTransaction(event, session.user.id, async (transaction) => {
    let clientId: string | null = null
    if (body.clientFinal) {
      const [client] = await transaction<{ id: string, nom: string, est_nouvelle: boolean }[]>`
        INSERT INTO entreprise_cliente (nom) VALUES (${body.clientFinal})
        ON CONFLICT (lower(btrim(nom))) DO UPDATE SET nom = entreprise_cliente.nom
        RETURNING id::text, nom, (xmax = 0) AS est_nouvelle
      `
      clientId = client!.id
      if (client!.est_nouvelle) objetsCrees.entreprises.push({ id: client!.id, nom: client!.nom })
    }

    // Client final connu : secteur et taille sont vidés (la base refuse les deux à la fois)
    await transaction`
      UPDATE opportunite SET
        titre = ${body.titre},
        source = ${body.source ?? null},
        type_mission = ${body.typeMission || null},
        niveau_recherche = ${body.niveauRecherche ?? null},
        client_final_id = ${clientId},
        client_final_secteur = ${clientId ? null : body.clientFinalSecteur || null},
        client_final_taille = ${clientId ? null : body.clientFinalTaille || null},
        apporteur_id = ${body.apporteurId},
        moteur_id = ${moteurId},
        tjm_annonce = ${body.tjmAnnonce ?? null},
        tjm_client = ${body.tjmClient ?? null},
        duree_annoncee_mois = ${body.dureeAnnonceeMois ?? null},
        charge = ${body.charge || null},
        ville = ${body.ville || null},
        mode = ${body.mode ?? null},
        timing = ${body.timing ?? null},
        mode_candidature = ${body.modeCandidature ?? null},
        mode_candidature_precision = ${body.modeCandidaturePrecision || null},
        niveau_diffusion = ${body.niveauDiffusion},
        lien_annonce_exterieure = ${lienAnnonce},
        temperature = ${body.temperature ?? null},
        date_signal = ${body.dateSignal}
      WHERE id = ${id}
    `

    // Technologies : la liste du formulaire remplace l'ancienne (ajouts, retraits, technologie principale)
    const noms = [...new Map(body.technologies.map(nom => [nom.toLocaleLowerCase('fr'), nom])).values()]
    const technologies: { id: string, nom: string }[] = []
    for (const nom of noms) {
      const [technologie] = await transaction<{ id: string, nom: string, est_nouvelle: boolean }[]>`
        INSERT INTO technologie (nom) VALUES (${nom})
        ON CONFLICT (lower(btrim(nom))) DO UPDATE SET nom = technologie.nom
        RETURNING id::text, nom, (xmax = 0) AS est_nouvelle
      `
      if (technologie!.est_nouvelle) objetsCrees.technologies.push({ id: technologie!.id, nom: technologie!.nom })
      technologies.push({ id: technologie!.id, nom })
    }

    // On retire d'abord la marque « principale » de toutes : si la base n'autorise qu'une principale
    // par opportunité, changer de principale ne se heurterait alors à aucune ligne encore marquée
    await transaction`
      UPDATE opportunite_technologie SET est_principale = FALSE WHERE opportunite_id = ${id}
    `
    if (technologies.length) {
      await transaction`
        DELETE FROM opportunite_technologie
        WHERE opportunite_id = ${id} AND technologie_id NOT IN ${transaction(technologies.map(t => t.id))}
      `
    } else {
      await transaction`DELETE FROM opportunite_technologie WHERE opportunite_id = ${id}`
    }
    for (const technologie of technologies) {
      await transaction`
        INSERT INTO opportunite_technologie (opportunite_id, technologie_id, est_principale)
        VALUES (${id}, ${technologie.id}, ${technologie.nom === body.technologiePrincipale})
        ON CONFLICT (opportunite_id, technologie_id) DO UPDATE SET est_principale = EXCLUDED.est_principale
      `
    }
  })

  return { id, objetsCrees }
})