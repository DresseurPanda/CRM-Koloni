// Renvoie la liste unique des consultants : les membres et les profils extérieurs (EF-21).
// Un profil extérieur devenu membre n'apparaît qu'une fois, comme membre.
// Droits  : tout membre connecté.
// Erreurs : 401 non connecté.
interface LigneConsultant {
  origine: 'membre' | 'exterieur'
  id: string
  nom: string
  prenom: string
  ville: string | null
  lien_linkedin: string | null
  disponibilite: string | null
  actif: boolean
  technologies: string[]
  date_sollicitation: string | null
}

export default defineEventHandler(async (event) => {
  await exigerSession(event)
  const sql = useDb(event)

  const lignes = await sql<LigneConsultant[]>`
    SELECT c.origine, c.id::text, c.nom, c.prenom, c.ville, c.lien_linkedin,
           c.disponibilite, c.actif,
           COALESCE(p.technologies::text[], ARRAY[]::text[]) AS technologies,
           to_char(p.date_sollicitation, 'YYYY-MM-DD') AS date_sollicitation
    FROM consultant c
    LEFT JOIN profil_exterieur_resume p
      ON c.origine = 'exterieur' AND p.id = c.id
    ORDER BY c.nom, c.prenom, c.origine
  `

  return lignes.map(l => ({
    origine: l.origine,
    id: l.id,
    nom: l.nom,
    prenom: l.prenom,
    ville: nullEnUndefined(l.ville),
    lienLinkedin: nullEnUndefined(l.lien_linkedin),
    disponibilite: nullEnUndefined(l.disponibilite),
    actif: l.actif,
    technologies: l.technologies,
    dateSollicitation: nullEnUndefined(l.date_sollicitation)
  }))
})
