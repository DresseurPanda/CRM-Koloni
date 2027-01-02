// Renvoie la liste des opportunités, de la plus récente à la plus ancienne selon la date du signal (EF-06).
// Droits  : tout membre connecté.
// Erreurs : 401 non connecté.
interface LigneOpportunite {
  id: string
  titre: string
  statut: string
  technologies: string[]
  familles_technologies: string[]
  societes_contacts: string[]
  ville: string | null
  mode: string | null
  client_final: string | null
  apporteur: string
  temperature: string | null
  date_signal: string
  raison_perte: string | null
  date_relance: string | null
}

export default defineEventHandler(async (event) => {
  await exigerSession(event)
  const sql = useDb(event)
  const vue = getQuery(event).vue
  if (vue && !['signe', 'perdu', 'relance'].includes(String(vue))) {
    throw createError({ statusCode: 400, statusMessage: 'Vue d’opportunités invalide' })
  }

  // La vue opportunite_resume réunit déjà les technologies (la principale d'abord), le client final et l'apporteur.
  // Les familles de ces technologies et les sociétés des contacts rattachés servent aux filtres de la page (sans doublon).
  const lignes = await sql<LigneOpportunite[]>`
    SELECT opportunite_resume.id::text, opportunite_resume.titre, opportunite_resume.statut,
           opportunite_resume.technologies, opportunite_resume.ville, opportunite_resume.mode,
           opportunite_resume.client_final, opportunite_resume.apporteur, opportunite_resume.temperature,
           to_char(opportunite_resume.date_signal, 'YYYY-MM-DD') AS date_signal,
           opportunite.raison_perte, to_char(opportunite.date_relance, 'YYYY-MM-DD') AS date_relance,
           ARRAY(
             SELECT DISTINCT ft.nom
             FROM opportunite_technologie ot
             JOIN technologie t ON t.id = ot.technologie_id
             JOIN famille_technologie ft ON ft.id = t.famille_id
             WHERE ot.opportunite_id = opportunite.id
             ORDER BY ft.nom
           ) AS familles_technologies,
           ARRAY(
             SELECT DISTINCT ec.nom
             FROM opportunite_contact oc
             JOIN contact c ON c.id = oc.contact_id
             JOIN entreprise_cliente ec ON ec.id = c.entreprise_cliente_id
             WHERE oc.opportunite_id = opportunite.id
             ORDER BY ec.nom
           ) AS societes_contacts
    FROM opportunite_resume
    JOIN opportunite USING (id)
    WHERE ${vue === 'signe' ? sql`opportunite.statut = 'signe'` : vue === 'perdu' ? sql`opportunite.statut = 'perdu'` : vue === 'relance' ? sql`opportunite.statut = 'en_pause' AND opportunite.date_relance <= CURRENT_DATE` : sql`TRUE`}
    ORDER BY opportunite_resume.date_signal DESC, opportunite_resume.id DESC
  `

  return lignes.map(l => ({
    id: l.id,
    titre: l.titre,
    statut: libelleStatut(l.statut),
    technologies: l.technologies,
    famillesTechnologies: l.familles_technologies,
    societesContacts: l.societes_contacts,
    ville: nullEnUndefined(l.ville),
    mode: libelleMode(l.mode),
    clientFinal: nullEnUndefined(l.client_final),
    apporteur: l.apporteur,
    temperature: libelleTemperature(l.temperature),
    dateSignal: l.date_signal,
    raisonPerte: nullEnUndefined(l.raison_perte),
    dateRelance: nullEnUndefined(l.date_relance)
  }))
})
