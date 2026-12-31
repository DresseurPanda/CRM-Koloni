// Ferme la session en cours (EF-01).
// Droits  : tout le monde, même sans session ouverte.
// Erreurs : aucune.
export default defineEventHandler(async (event) => {
  await clearUserSession(event)
  return { ok: true }
})
