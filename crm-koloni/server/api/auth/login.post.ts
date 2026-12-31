// Vérifie le mail et le mot de passe d'un membre, puis ouvre sa session (EF-01).
// Droits  : tout le monde, sans connexion.
// Erreurs : 400 donnée invalide, 401 identifiants incorrects ou compte désactivé.
import * as z from 'zod'
import type { Role } from '#shared/types/utilisateur'

interface LigneMembre {
  id: string
  nom: string
  prenom: string
  mail: string
  role: Role
  actif: boolean
  mot_de_passe_hash: string | null
  disponibilite_a_confirmer: boolean
}

const schema = z.object({
  mail: z.email(),
  password: z.string().min(1)
})

// Ce hash d'un mot de passe quelconque est vérifié quand le mail est inconnu :
// le temps de réponse ne révèle donc pas si le compte existe.
const HASH_FICTIF = '$scrypt$n=16384,r=8,p=1$DL6Gl8JLEOmEo4pE79bxPQ$0zrAQZZdzQt1ZL+Bqryu7929gh8UXWYWeJQT2MAMaejWLxoxTDApIk6PxjbBYzqVvs4G4vALyzWjcna6a7q3Qg'

export default defineEventHandler(async (event) => {
  const { mail, password } = await lireCorps(event, schema)
  const sql = useDb(event)

  const [membre] = await sql<LigneMembre[]>`
    SELECT id::text, nom, prenom, mail, role, actif, mot_de_passe_hash,
           (dispo_confirmee_le IS NULL OR dispo_confirmee_le < CURRENT_DATE - 30) AS disponibilite_a_confirmer
    FROM membre
    WHERE lower(mail) = lower(${mail})
  `

  const valide = await verifyPassword(membre?.mot_de_passe_hash ?? HASH_FICTIF, password)
  if (!membre || !membre.actif || !valide) {
    throw createError({ statusCode: 401, statusMessage: 'Adresse mail ou mot de passe incorrect' })
  }

  await setUserSession(event, {
    user: { id: membre.id, nom: membre.nom, prenom: membre.prenom, mail: membre.mail },
    role: membre.role
  })

  return {
    id: membre.id,
    role: membre.role,
    disponibiliteAConfirmer: membre.disponibilite_a_confirmer
  }
})
