/**
 * Ce fichier ramène le membre à la connexion quand le serveur refuse un appel avec 401 (EF-01).
 *
 * Cela arrive quand la session a expiré ou quand le compte a été désactivé, sur une page restée ouverte.
 */

export default defineNuxtPlugin(() => {
  const { isAuthenticated, logout } = useAuth()
  const router = useRouter()
  const toast = useToast()

  let retourEnCours = false

  const revenirALaConnexion = async () => {
    // Une page peut lancer plusieurs appels à la fois : seul le premier refus déclenche le retour.
    if (retourEnCours) return
    retourEnCours = true
    try {
      await logout()
      await router.push('/connexion/login')
      toast.add({ title: 'Session expirée', description: 'Reconnectez-vous pour continuer.', color: 'warning' })
    } catch (error) {
      console.error('Retour à la connexion impossible :', error)
    } finally {
      retourEnCours = false
    }
  }

  // useFetch garde le $fetch créé au démarrage de Nuxt : remplacer $fetch ici ne changerait donc rien pour lui.
  // Tous deux passent par window.fetch, qui permet de couvrir tous les appels au même endroit.
  const fetchNavigateur = window.fetch
  window.fetch = async (...parametres) => {
    const reponse = await fetchNavigateur(...parametres)
    // Sans membre connecté, un 401 vient de la page de connexion : c'est un mauvais mot de passe.
    if (reponse.status === 401 && isAuthenticated.value) void revenirALaConnexion()
    return reponse
  }
})
