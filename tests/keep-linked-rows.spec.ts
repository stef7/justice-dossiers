import { sql } from '@payloadcms/db-d1-sqlite';
import type { Payload } from 'payload';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { keepLinkedRows } from '@/db/keepLinkedRows';

import { testPayload } from './helpers/payload';

let payload: Payload;
const run = (query: string) => payload.db.drizzle.run(sql.raw(query));
const all = (query: string) => payload.db.drizzle.all<Record<string, unknown>>(sql.raw(query));

describe('keeping linked rows through a table rebuild', () => {
  beforeAll(async () => {
    payload = await testPayload();
    // A parent, a child of each kind of link, and a grandchild under the cascading child.
    await run('CREATE TABLE zz_parent (id integer PRIMARY KEY NOT NULL, name text)');
    await run(
      'CREATE TABLE zz_cascade (id integer PRIMARY KEY NOT NULL, parent_id integer NOT NULL REFERENCES zz_parent(id) ON DELETE cascade)',
    );
    await run(
      'CREATE TABLE zz_grandchild (id integer PRIMARY KEY NOT NULL, cascade_id integer NOT NULL REFERENCES zz_cascade(id) ON DELETE cascade)',
    );
    await run(
      'CREATE TABLE zz_optional (id integer PRIMARY KEY NOT NULL, parent_id integer REFERENCES zz_parent(id) ON DELETE set null)',
    );
    await run(
      'CREATE TABLE zz_required (id integer PRIMARY KEY NOT NULL, parent_id integer NOT NULL REFERENCES zz_parent(id) ON DELETE set null)',
    );
    await run(
      'CREATE TABLE zz_blocking (id integer PRIMARY KEY NOT NULL, parent_id integer REFERENCES zz_parent(id) ON DELETE no action)',
    );
    await run(`INSERT INTO zz_parent VALUES (1, 'one'), (2, 'two')`);
    await run('INSERT INTO zz_cascade VALUES (10, 1), (11, 2)');
    await run('INSERT INTO zz_grandchild VALUES (20, 10)');
    await run('INSERT INTO zz_optional VALUES (30, 1), (31, NULL)');
    await run('INSERT INTO zz_required VALUES (40, 2)');
    await run('INSERT INTO zz_blocking VALUES (50, 1)');
  });

  // Leave no extra tables behind: the next test file's schema push would stop to ask about them.
  afterAll(async () => {
    for (const table of [
      'zz_grandchild',
      'zz_cascade',
      'zz_optional',
      'zz_required',
      'zz_blocking',
      'zz_parent',
    ]) {
      await run(`DROP TABLE IF EXISTS ${table}`);
    }
  });

  it('restores every linked row after the parent is dropped and rebuilt', async () => {
    const restore = await keepLinkedRows(payload.db.drizzle, ['zz_parent']);
    // What a generated migration does: copy, drop, rename, here adding a column.
    await run(
      'CREATE TABLE __new_zz_parent (id integer PRIMARY KEY NOT NULL, name text, extra text)',
    );
    await run('INSERT INTO __new_zz_parent (id, name) SELECT id, name FROM zz_parent');
    await run('DROP TABLE zz_parent');
    await run('ALTER TABLE __new_zz_parent RENAME TO zz_parent');
    await restore();

    await expect(all('SELECT id, parent_id FROM zz_cascade ORDER BY id')).resolves.toStrictEqual([
      { id: 10, parent_id: 1 },
      { id: 11, parent_id: 2 },
    ]);
    await expect(all('SELECT id, cascade_id FROM zz_grandchild')).resolves.toStrictEqual([
      { id: 20, cascade_id: 10 },
    ]);
    await expect(all('SELECT id, parent_id FROM zz_optional ORDER BY id')).resolves.toStrictEqual([
      { id: 30, parent_id: 1 },
      { id: 31, parent_id: null },
    ]);
    await expect(all('SELECT id, parent_id FROM zz_required')).resolves.toStrictEqual([
      { id: 40, parent_id: 2 },
    ]);
    await expect(all('SELECT id, parent_id FROM zz_blocking')).resolves.toStrictEqual([
      { id: 50, parent_id: 1 },
    ]);
    await expect(
      all(`SELECT name FROM sqlite_master WHERE name LIKE '\\_\\_keep%' ESCAPE '\\'`),
    ).resolves.toStrictEqual([]);
  });
});
