// Renvoie la fiche d'un profil extérieur, avec ses technologies et ses sollicitations (EF-20).
// Droits  : tout membre connecté.
// Erreurs : 400 identifiant invalide, 401 non connecté, 404 profil introuvable.
interface LigneProfil {
  id: string
  nom: string
  prenom: string
  moyen_contact: string
  lien_linkedin: string | null
  niveau: string | null
  experiences_cles: string | null
  ville: string | null
  disponibilite: string | null
  tjm: string | null
  auteur: string
  date_creation: string
  technologies: string[]
}

interface LigneSollicitation {
  opportunite_id: string
  titre: string
  statut: string
  sollicite_par: string
  date_sollicitation: string
  issue: string | null
}

export default defineEventHandler(async (event) => {
  await exigerSession(event)
  const { id } = await getValidatedRouterParams(event, identifiantProfilExterieur.parse)
  const sql = useDb(event)

  const [[profil], sollicitations] = await Promise.all([
    sql<LigneProfil[]>`
      SELECT p.id::text, p.nom, p.prenom, p.moyen_contact, p.lien_linkedin, p.niveau, p.experiences_cles,
             p.ville, p.disponibilite, p.tjm::text, a.prenom || ' ' || a.nom AS auteur,
             to_char(p.date_creation AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD') AS date_creation,
             r.technologies
      FROM profil_exterieur p
      JOIN membre a ON a.id = p.auteur_id
      JOIN profil_exterieur_resume r ON r.id = p.id
      WHERE p.id = ${id}
    `,
    // Il y a une ligne par opportunité, de la sollicitation la plus récente à la plus ancienne.
    sql<LigneSollicitation[]>`
      SELECT o.id::text AS opportunite_id, o.titre, o.statut, m.prenom || ' ' || m.nom AS sollicite_par,
             to_char(s.date_sollicitation, 'YYYY-MM-DD') AS date_sollicitation, s.issue
      FROM profil_exterieur_opportunite s
      JOIN opportunite o ON o.id = s.opportunite_id
      JOIN membre m ON m.id = s.sollicite_par_id
      WHERE s.profil_exterieur_id = ${id}
      ORDER BY s.date_sollicitation DESC, o.id DESC
    `
  ])

  if (!profil) {
    throw createError({ statusCode: 404, statusMessage: 'Profil extérieur introuvable' })
  }

  return {
    id: profil.id,
    nom: profil.nom,
    prenom: profil.prenom,
    moyenContact: profil.moyen_contact,
    lienLinkedin: nullEnUndefined(profil.lien_linkedin),
    niveau: nullEnUndefined(profil.niveau),
    libelleNiveau: libelleNiveau(profil.niveau),
    experiencesCles: nullEnUndefined(profil.experiences_cles),
    ville: nullEnUndefined(profil.ville),
    disponibilite: nullEnUndefined(profil.disponibilite),
    tjm: profil.tjm === null ? undefined : Number(profil.tjm),
    technologies: profil.technologies,
    auteur: profil.auteur,
    dateCreation: profil.date_creation,
    sollicitations: sollicitations.map(s => ({
      opportuniteId: s.opportunite_id,
      titre: s.titre,
      statut: libelleStatut(s.statut),
      sollicitePar: s.sollicite_par,
      date: s.date_sollicitation,
      // L'issue reste vide tant que la sollicitation est en cours.
      issue: nullEnUndefined(s.issue),
      libelleIssue: libelleIssueSollicitation(s.issue)
    }))
  }
})
