import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

import { describe, expect, it } from 'vitest'

import { copyDatabase, parentsFirst, type Query } from '../scripts/copy-database'

/** Real SQLite databases that check every row as it goes in, the strictest a copy can meet. */
const databases = (...names: string[]) => {
  const open = new Map(names.map((name) => [name, new DatabaseSync(':memory:')]))
  for (const database of open.values()) database.exec('pragma foreign_keys = on')
  const query: Query = (name, sql, params = []) =>
    Promise.resolve(
      open
        .get(name)!
        .prepare(sql)
        .all(...(params as SQLInputValue[])),
    )
  return { open, query }
}

describe('copying a database', () => {
  it('copies tables, rows and indexes when a table is created before the one it points to', async () => {
    const { open, query } = databases('from', 'to')
    open.get('from')!.exec(`
      create table sessions (id text primary key, parent_id integer not null references people(id) on delete cascade);
      create index sessions_parent_idx on sessions (parent_id);
      create table people (id integer primary key autoincrement, email text not null, boss_id integer references people(id), note text);
      create unique index people_email_idx on people (email);
      insert into people (id, email, boss_id, note) values (1, 'a@example.test', null, 'semi; colon' || char(10) || 'new line'), (2, 'b@example.test', 1, null);
      insert into sessions values ('s1', 2), ('s2', 1);
      analyze;
    `)

    expect(await copyDatabase(query, 'from', 'to')).toEqual({ people: 2, sessions: 2 })

    for (const table of ['people', 'sessions'])
      expect(await query('to', `select * from ${table} order by id`)).toEqual(
        await query('from', `select * from ${table} order by id`),
      )
    const indexes = `select name from sqlite_master where type = 'index' and sql is not null order by name`
    expect(await query('to', indexes)).toEqual(await query('from', indexes))
    expect(await query('to', 'pragma foreign_key_check')).toEqual([])
    // The next new row continues after the copied ones.
    await query('to', `insert into people (email) values ('c@example.test')`)
    expect(await query('to', 'select max(id) as id from people')).toEqual([{ id: 3 }])
  })

  it('stops with the names when two tables point at each other', () => {
    expect(() =>
      parentsFirst(
        new Map([
          ['a', ['b']],
          ['b', ['a']],
        ]),
      ),
    ).toThrow('a → b → a')
  })
})
