// Modifie la fiche d'un profil extérieur (EF-20).
// Seuls les champs envoyés changent ; envoyer null (ou un texte vide) efface un champ facultatif.
// La liste des technologies envoyée remplace l'ancienne.
// Droits  : tout membre connecté.
// Erreurs : 400 donnée invalide, 401 non connecté, 404 profil introuvable.
interface LigneProfil {
  prenom: string
  nom: string
  moyen_contact: string
  lien_linkedin: string | null
  niveau: string | null
  experiences_cles: string | null
  ville: string | null
  disponibilite: string | null
  tjm: string | null
}

const champsModifiables = champsProfilExterieur.partial().refine(donnees => Object.keys(donnees).length > 0, {
  message: 'Rien à modifier'
})

// Un champ non envoyé (undefined) garde sa valeur actuelle, alors qu'un champ à null est vidé.
const nouvelleValeur = <T>(envoye: T | null | undefined, actuel: T | null) => envoye === undefined ? actuel : envoye

export default defineEventHandler(async (event) => {
  const session = await exigerSession(event)
  const { id } = await getValidatedRouterParams(event, identifiantProfilExterieur.parse)
  const modifs = await lireCorps(event, champsModifiables)

  try {
    return await enTransaction(event, session.user.id, async (tx) => {
      const [actuel] = await tx<LigneProfil[]>`
        SELECT prenom, nom, moyen_contact, lien_linkedin, niveau, experiences_cles, ville, disponibilite, tjm::text
        FROM profil_exterieur
        WHERE id = ${id}
        FOR UPDATE
      `
      if (!actuel) {
        throw createError({ statusCode: 404, statusMessage: 'Profil extérieur introuvable' })
      }

      // Une modification qui ne change rien n'est pas journalisée (cf. trg_journal_profil_exterieur).
      await tx`
        UPDATE profil_exterieur
        SET prenom = ${modifs.prenom ?? actuel.prenom},
            nom = ${modifs.nom ?? actuel.nom},
            moyen_contact = ${modifs.moyenContact ?? actuel.moyen_contact},
            lien_linkedin = ${nouvelleValeur(modifs.lienLinkedin, actuel.lien_linkedin)},
            niveau = ${nouvelleValeur(modifs.niveau, actuel.niveau)},
            experiences_cles = ${nouvelleValeur(modifs.experiencesCles, actuel.experiences_cles)},
            ville = ${nouvelleValeur(modifs.ville, actuel.ville)},
            disponibilite = ${nouvelleValeur(modifs.disponibilite, actuel.disponibilite)},
            tjm = ${nouvelleValeur<number | string>(modifs.tjm, actuel.tjm)}
        WHERE id = ${id}
      `

      let technologies: Awaited<ReturnType<typeof ajouterTechnologiesProfil>> = []
      if (modifs.technologies) {
        await tx`DELETE FROM profil_exterieur_technologie WHERE profil_exterieur_id = ${id}`
        technologies = await ajouterTechnologiesProfil(tx, id, modifs.technologies)
      }

      return { id, objetsCrees: { technologies } }
    })
  } catch (error) {
    throw erreurSql(error)
  }
})
