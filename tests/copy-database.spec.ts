import type { SQLInputValue } from 'node:sqlite';
import { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import type { Query } from '../scripts/copy-database';
import { copyDatabase, parentsFirst } from '../scripts/copy-database';

/** Real SQLite databases that check every row as it goes in, the strictest a copy can meet. */
const databases = () => {
  const open = { from: new DatabaseSync(':memory:'), to: new DatabaseSync(':memory:') };
  for (const database of Object.values(open)) database.exec('pragma foreign_keys = on');
  const query: Query = async (name, sql, params = []) => {
    if (name !== 'from' && name !== 'to') throw new Error(`No database named ${name}`);
    // SQLite answers at once; Cloudflare's API, which this stands in for, answers later.
    const rows = await Promise.resolve(open[name].prepare(sql).all(...(params as SQLInputValue[])));
    return rows;
  };
  return { open, query };
};

describe('copying a database', () => {
  it('copies tables, rows and indexes when a table is created before the one it points to', async () => {
    const { open, query } = databases();
    open.from.exec(`
      create table sessions (id text primary key, parent_id integer not null references people(id) on delete cascade);
      create index sessions_parent_idx on sessions (parent_id);
      create table people (id integer primary key autoincrement, email text not null, boss_id integer references people(id), note text);
      create unique index people_email_idx on people (email);
      insert into people (id, email, boss_id, note) values (1, 'a@example.test', null, 'semi; colon' || char(10) || 'new line'), (2, 'b@example.test', 1, null);
      insert into sessions values ('s1', 2), ('s2', 1);
      analyze;
    `);

    await expect(copyDatabase(query, 'from', 'to')).resolves.toStrictEqual({
      people: 2,
      sessions: 2,
    });

    const indexes = `select name from sqlite_master where type = 'index' and sql is not null order by name`;
    for (const sql of [
      'select * from people order by id',
      'select * from sessions order by id',
      indexes,
    ])
      await expect(query('to', sql)).resolves.toStrictEqual(await query('from', sql));
    await expect(query('to', 'pragma foreign_key_check')).resolves.toStrictEqual([]);
    // The next new row continues after the copied ones.
    await query('to', `insert into people (email) values ('c@example.test')`);
    await expect(query('to', 'select id from people where id = 3')).resolves.toHaveLength(1);
  });

  it('stops with the names when two tables point at each other', () => {
    expect(() =>
      parentsFirst(
        new Map([
          ['a', ['b']],
          ['b', ['a']],
        ]),
      ),
    ).toThrow('a → b → a');
  });
});
