/**
 * Ce fichier contrôle l'accès à chaque page selon la connexion et le rôle (EF-01, EF-02).
 *
 * Il ne protège que l'affichage : les données sont protégées par les routes API.
 */

import { Role } from '#shared/types/utilisateur'

export default defineNuxtRouteMiddleware((to) => {
  const { isAuthenticated, role } = useAuth()

  // Un membre déjà connecté n'a rien à faire sur la page de connexion : il est renvoyé à l'accueil.
  if (to.path === '/connexion/login') {
    return isAuthenticated.value ? navigateTo('/', { replace: true }) : true
  }

  // Toutes les autres pages exigent d'être connecté.
  if (!isAuthenticated.value) return navigateTo('/connexion/login', { replace: true })

  // La gestion des comptes est réservée aux administrateurs.
  if (to.path.startsWith('/comptes') && role.value !== Role.admin) {
    return navigateTo('/', { replace: true })
  }
})
