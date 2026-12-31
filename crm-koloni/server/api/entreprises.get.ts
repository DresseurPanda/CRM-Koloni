// Renvoie la liste des entreprises clientes, pour choisir celle d'un contact (EF-19).
// Droits  : tout membre connecté.
// Erreurs : 401 non connecté.
export default defineEventHandler(async (event) => {
  await exigerSession(event)
  const sql = useDb(event)

  return await sql<{ id: string, nom: string }[]>`
    SELECT id::text, nom
    FROM entreprise_cliente
    ORDER BY nom
  `
})
