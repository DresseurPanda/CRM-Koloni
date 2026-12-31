/**
 * Ce fichier décrit à nuxt-auth-utils le contenu de la session d'un membre.
 */

import type { Role } from './utilisateur'

declare module '#auth-utils' {
  interface User {
    id: string
    nom: string
    prenom: string
    mail: string
  }
  interface UserSession {
    role: Role
  }
}

export {}
