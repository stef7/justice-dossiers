// Copies one database into another, empty one: every table, every row, then every index.
// It works through a `query` function, so no export file is ever written. Used by the
// move-database workflow, and tested against real SQLite databases in tests/copy-database.spec.ts.

import { z } from 'zod'

type Row = Record<string, unknown>
/** Runs one SQL statement on the named database and returns its rows. */
export type Query = (database: string, sql: string, params?: unknown[]) => Promise<Row[]>

/** Tables SQLite and Cloudflare keep for themselves: each database makes its own. */
const OWN = `name not like 'sqlite\\_%' escape '\\' and name not like '\\_cf\\_%' escape '\\'`

/**
 * Tables sorted so that each comes after every table its rows point to. Rows can then be copied
 * one at a time without ever pointing at a row that isn't there yet.
 */
export const parentsFirst = (parents: Map<string, string[]>): string[] => {
  const sorted: string[] = []
  const visit = (table: string, path: string[]) => {
    if (sorted.includes(table)) return
    if (path.includes(table))
      throw new Error(`Tables point at each other: ${[...path, table].join(' → ')}`)
    for (const parent of parents.get(table) ?? []) visit(parent, [...path, table])
    sorted.push(table)
  }
  for (const table of parents.keys()) visit(table, [])
  return sorted
}

/** Copies `from` into `to`, which must be empty. Returns how many rows each table received. */
export const copyDatabase = async (
  query: Query,
  from: string,
  to: string,
): Promise<Record<string, number>> => {
  const objects = await query(
    from,
    `select type, name, sql from sqlite_master where sql is not null and ${OWN} order by rowid`,
  )
  const tables = objects.filter(({ type }) => type === 'table')

  const parents = new Map<string, string[]>()
  for (const { name } of tables) {
    const links = await query(from, `pragma foreign_key_list("${String(name)}")`)
    // A table may point at itself (a parent row in the same table): that needs no ordering.
    parents.set(
      String(name),
      [...new Set(links.map(({ table }) => String(table)))].filter((parent) => parent !== name),
    )
  }

  for (const { sql } of tables) await query(to, String(sql))

  const copied: Record<string, number> = {}
  for (const table of parentsFirst(parents)) {
    const rows = await query(from, `select * from "${table}"`)
    for (const row of rows) {
      const columns = Object.keys(row)
      await query(
        to,
        `insert into "${table}" (${columns.map((column) => `"${column}"`).join(', ')}) values (${columns.map(() => '?').join(', ')})`,
        Object.values(row),
      )
    }
    copied[table] = rows.length
  }

  // Indexes last: faster, and a unique index would otherwise be checked row by row for nothing.
  for (const { type, sql } of objects) if (type !== 'table') await query(to, String(sql))
  return copied
}

const reply = z.object({
  success: z.boolean(),
  errors: z.array(z.object({ message: z.string() })).default([]),
  result: z.unknown(),
})
const databaseList = z.array(z.object({ name: z.string(), uuid: z.string() }))
const queryResults = z.array(z.object({ results: z.array(z.record(z.unknown())) }))

/** A `query` that reaches Cloudflare's databases by name through its API. */
export const cloudflareQuery = async (
  account: string,
  token: string,
  onId: (id: string) => void = () => {},
): Promise<Query> => {
  const api = async (path: string, body?: object) => {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database${path}`,
      {
        method: body ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      },
    )
    const { success, errors, result } = reply.parse(await response.json())
    if (!success)
      throw new Error(errors.map(({ message }) => message).join('; ') || response.statusText)
    return result
  }
  const ids = new Map<string, string>()
  for (const { name, uuid } of databaseList.parse(await api('?per_page=100'))) {
    onId(uuid)
    ids.set(name, uuid)
  }
  return async (database, sql, params = []) => {
    const id = ids.get(database)
    if (id === undefined) throw new Error(`No database named ${database}`)
    const [first] = queryResults.parse(await api(`/${id}/query`, { sql, params }))
    return first?.results ?? []
  }
}
