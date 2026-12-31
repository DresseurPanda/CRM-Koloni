// Crée la fiche d'un profil extérieur au collectif, dont l'auteur est le membre connecté (EF-20).
// Droits  : tout membre connecté.
// Erreurs : 400 donnée invalide, 401 non connecté.
export default defineEventHandler(async (event) => {
  const session = await exigerSession(event)
  const profil = await lireCorps(event, champsProfilExterieur)

  try {
    const resultat = await enTransaction(event, session.user.id, async (tx) => {
      const [cree] = await tx<{ id: string }[]>`
        INSERT INTO profil_exterieur (prenom, nom, moyen_contact, lien_linkedin, niveau, experiences_cles,
                                      ville, disponibilite, tjm, auteur_id)
        VALUES (${profil.prenom}, ${profil.nom}, ${profil.moyenContact}, ${profil.lienLinkedin ?? null},
                ${profil.niveau ?? null}, ${profil.experiencesCles ?? null}, ${profil.ville ?? null},
                ${profil.disponibilite ?? null}, ${profil.tjm ?? null}, ${session.user.id})
        RETURNING id::text
      `
      const technologies = await ajouterTechnologiesProfil(tx, cree!.id, profil.technologies)

      return { id: cree!.id, objetsCrees: { technologies } }
    })

    setResponseStatus(event, 201)
    return resultat
  } catch (error) {
    throw erreurSql(error)
  }
})
