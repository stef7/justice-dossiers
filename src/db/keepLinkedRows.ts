import { sql } from '@payloadcms/db-d1-sqlite'
import type { MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

type DB = MigrateUpArgs['db']

// `lose`: dropping the parent removes the row (CASCADE), or would be blocked by it, so it is
// deleted first. `empty`: dropping the parent only empties the link (SET NULL on a nullable column).
type ForeignKey = { child: string; column: string; parent: string; effect: 'lose' | 'empty' }

const quote = (name: string) => `\`${name.replaceAll('`', '``')}\``
const keepName = (table: string) => `__keep_${table}`

async function rows<T>(db: DB, query: string): Promise<T[]> {
  return db.all<T>(sql.raw(query))
}

async function columnInfo(db: DB, table: string) {
  return rows<{ name: string; notnull: number }>(
    db,
    `SELECT name, "notnull" FROM pragma_table_info('${table}')`,
  )
}

async function columns(db: DB, table: string): Promise<string[]> {
  return (await columnInfo(db, table)).map((c) => c.name)
}

/** Every foreign key in the database, and what dropping its parent table does to its rows. */
async function foreignKeys(db: DB): Promise<ForeignKey[]> {
  const tables = (
    await rows<{ name: string }>(
      db,
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE '__keep_%'`,
    )
  ).map((t) => t.name)

  const keys: ForeignKey[] = []
  for (const child of tables) {
    const list = await rows<{ from: string; table: string; on_delete: string }>(
      db,
      `SELECT "from", "table", on_delete FROM pragma_foreign_key_list('${child}')`,
    )
    const required = new Set(
      (await columnInfo(db, child)).filter((c) => c.notnull).map((c) => c.name),
    )
    for (const key of list) {
      const onDelete = key.on_delete.toUpperCase()
      const empties = onDelete === 'SET NULL' && !required.has(key.from)
      keys.push({ child, column: key.from, parent: key.table, effect: empties ? 'empty' : 'lose' })
    }
  }
  return keys
}

/**
 * The tables to copy, in the order they are reached so parents come before their children, and
 * the tables whose rows the drops can remove: the rebuilt ones, and anything a cascade reaches.
 */
function reach(keys: ForeignKey[], rebuilt: string[]) {
  const losing = new Set(rebuilt)
  const kept: string[] = []
  const queue = [...rebuilt]
  for (let parent = queue.shift(); parent !== undefined; parent = queue.shift()) {
    for (const key of keys.filter((k) => k.parent === parent)) {
      if (!kept.includes(key.child)) kept.push(key.child)
      if (key.effect === 'lose' && !losing.has(key.child)) {
        losing.add(key.child)
        queue.push(key.child)
      }
    }
  }
  return { kept, losing }
}

/** Restore parents before children: a table waits for every kept table it links to. */
function restoreOrder(keys: ForeignKey[], kept: string[]): string[] {
  const ordered: string[] = []
  const pending = [...kept]
  while (pending.length > 0) {
    const ready = pending.find((table) =>
      keys.every((k) => k.child !== table || k.parent === table || !pending.includes(k.parent)),
    )
    if (!ready)
      throw new Error(
        `Can't order the rows of ${pending.join(', ')} for restoring: their links loop.`,
      )
    ordered.push(ready)
    pending.splice(pending.indexOf(ready), 1)
  }
  return ordered
}

/** Put back the kept rows that are missing, and the links that were emptied, then tidy up. */
async function restore(
  db: DB,
  { kept, links, ordered }: { kept: string[]; links: Links; ordered: string[] },
) {
  for (const table of ordered) {
    const now = await columns(db, table)
    const before = await columns(db, keepName(table))
    const shared = now
      .filter((c) => before.includes(c))
      .map((name) => quote(name))
      .join(', ')
    await db.run(
      sql.raw(
        `INSERT INTO ${quote(table)} (${shared}) SELECT ${shared} FROM ${quote(keepName(table))} WHERE id NOT IN (SELECT id FROM ${quote(table)})`,
      ),
    )
    for (const key of links(table).filter((k) => k.effect === 'empty')) {
      if (!now.includes(key.column) || !before.includes(key.column)) continue
      const column = quote(key.column)
      await db.run(
        sql.raw(
          `UPDATE ${quote(table)} SET ${column} = (SELECT k.${column} FROM ${quote(keepName(table))} k WHERE k.id = ${quote(table)}.id) WHERE ${column} IS NULL AND id IN (SELECT id FROM ${quote(keepName(table))} WHERE ${column} IS NOT NULL)`,
        ),
      )
    }
  }
  for (const table of kept) await db.run(sql.raw(`DROP TABLE ${quote(keepName(table))}`))
}

/** A table's links to tables whose rows the drops can remove. */
type Links = (table: string) => ForeignKey[]

/**
 * Keeps the rows that link to tables a migration rebuilds, and returns a step that puts them back.
 *
 * A generated SQLite migration rebuilds a table by creating a copy, dropping the original and
 * renaming the copy. D1 ignores `PRAGMA foreign_keys=OFF`, so dropping the original runs every
 * `ON DELETE` action against it: linked rows are deleted (CASCADE), their links are emptied
 * (SET NULL), or the drop fails (NO ACTION, or SET NULL on a required column). `PRAGMA defer_foreign_keys` doesn't stop
 * CASCADE either. So before the rebuild this copies every table that links to a rebuilt table
 * (and every table that links to those, where a cascade would reach it), clears the rows that
 * would block the drop, and afterwards restores missing rows and emptied links.
 *
 * Call it before the first statement of the migration and await the returned step after the last.
 */
export async function keepLinkedRows(db: DB, rebuilt: string[]): Promise<() => Promise<void>> {
  const keys = await foreignKeys(db)
  const { kept, losing } = reach(keys, rebuilt)
  const ordered = restoreOrder(keys, kept)
  const links: Links = (table) => keys.filter((k) => k.child === table && losing.has(k.parent))

  for (const table of kept) {
    if (!(await columns(db, table)).includes('id')) {
      throw new Error(`Can't keep the rows of ${table} through the rebuild: it has no id column.`)
    }
    await db.run(sql.raw(`DROP TABLE IF EXISTS ${quote(keepName(table))}`))
    await db.run(sql.raw(`CREATE TABLE ${quote(keepName(table))} AS SELECT * FROM ${quote(table)}`))
  }
  // Delete the rows that would block a drop, deepest tables first so nothing below blocks them.
  for (const table of ordered.toReversed()) {
    for (const key of links(table)) {
      if (key.effect === 'lose') {
        await db.run(sql.raw(`DELETE FROM ${quote(table)} WHERE ${quote(key.column)} IS NOT NULL`))
      }
    }
  }

  return async () => restore(db, { kept, links, ordered })
}
