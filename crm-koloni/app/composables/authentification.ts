/**
 * Ce fichier donne aux pages l'accès à la session du membre connecté (EF-01).
 *
 * Il s'appuie sur nuxt-auth-utils. Le rôle lu ici sert à l'affichage : le serveur le relit en base à chaque appel.
 */

import { Role } from '#shared/types/utilisateur'

/** Renvoie le membre connecté, son rôle et de quoi recharger ou fermer sa session. */
export const useAuth = () => {
  const { user, loggedIn, session, clear, fetch } = useUserSession()

  // Indique si une session est ouverte.
  const isAuthenticated = computed(() => loggedIn.value)
  // Sans rôle dans la session, l'utilisateur est traité comme un simple membre.
  const role = computed(() => (session.value?.role as Role) ?? Role.membre)
  // Indique si le membre connecté est administrateur.
  const isAdmin = computed(() => role.value === Role.admin)

  return {
    isAuthenticated,
    user: readonly(user),
    role,
    isAdmin,
    session: readonly(session),

    refresh: fetch,
    logout: clear
  }
}
