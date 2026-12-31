/**
 * Ce fichier donne accès à la base PostgreSQL.
 *
 * Les paramètres viennent de runtimeConfig.database (variables NUXT_DATABASE_*).
 */

import type { H3Event } from 'h3'
import postgres from 'postgres'

let sql: postgres.Sql | undefined

/** Renvoie le pool de connexions, créé au premier appel puis réutilisé par toutes les routes. */
export const useDb = (event: H3Event) => {
  if (!sql) {
    const { host, port, name, user, password } = useRuntimeConfig(event).database
    sql = postgres({
      host,
      port: Number(port),
      database: name,
      username: user,
      password,
      max: 10,
      idle_timeout: 30,
      connect_timeout: 10
    })
  }
  return sql
}

/**
 * Exécute une écriture dans une transaction dont l'auteur est le membre connecté.
 *
 * Les triggers de la base lisent l'auteur dans app.current_membre_id pour remplir le journal.
 * `set_config(..., true)` limite cette valeur à la transaction : avec un SET de session,
 * l'identifiant d'un membre passerait à la requête suivante du pool.
 */
export const enTransaction = <T>(event: H3Event, membreId: string, action: (tx: postgres.TransactionSql) => Promise<T>) =>
  useDb(event).begin(async (tx) => {
    await tx`SELECT set_config('app.current_membre_id', ${membreId}, true)`
    return action(tx)
  }) as Promise<T>
