import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'
import { keepLinkedRows } from '../db/keepLinkedRows'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  // Keep who owed each deadline. 'body' becomes the body of the deadline's first matter; 'me'
  // has no person to point at yet, so it is left for the loader to fill in.
  await db.run(sql`CREATE TABLE \`__keep_deadline_owed_by\` AS SELECT \`id\`, \`owed_by\` FROM \`deadlines\`;`)
  await db.run(sql`CREATE TABLE \`__keep_deadline_version_owed_by\` AS SELECT \`id\`, \`version_owed_by\` FROM \`_deadlines_v\`;`)
  const restoreLinkedRows = await keepLinkedRows(db, ['deadlines', '_deadlines_v'])
  await db.run(sql`CREATE TABLE \`matters_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`matters_texts_order_parent\` ON \`matters_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_matters_v_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_matters_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_matters_v_texts_order_parent\` ON \`_matters_v_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`deadlines_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`deadlines_citations_order_idx\` ON \`deadlines_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_parent_id_idx\` ON \`deadlines_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_authority_idx\` ON \`deadlines_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`_deadlines_v_version_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_deadlines_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_order_idx\` ON \`_deadlines_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_parent_id_idx\` ON \`_deadlines_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_authority_idx\` ON \`_deadlines_v_version_citations\` (\`authority_id\`);`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_deadlines\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`summary\` text NOT NULL,
  	\`set_by_id\` integer,
  	\`set_on\` text,
  	\`derived\` integer DEFAULT false,
  	\`due_on\` text NOT NULL,
  	\`met_by_id\` integer,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`deleted_at\` text,
  	FOREIGN KEY (\`case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`set_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`met_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_deadlines\`("id", "case_id", "summary", "set_by_id", "set_on", "derived", "due_on", "met_by_id", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "summary", "set_by_id", "set_on", 0, "due_on", "met_by_id", "updated_at", "created_at", "deleted_at" FROM \`deadlines\`;`)
  await db.run(sql`DROP TABLE \`deadlines\`;`)
  await db.run(sql`ALTER TABLE \`__new_deadlines\` RENAME TO \`deadlines\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`deadlines_case_idx\` ON \`deadlines\` (\`case_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_set_by_idx\` ON \`deadlines\` (\`set_by_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_met_by_idx\` ON \`deadlines\` (\`met_by_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_updated_at_idx\` ON \`deadlines\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_created_at_idx\` ON \`deadlines\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_deleted_at_idx\` ON \`deadlines\` (\`deleted_at\`);`)
  await db.run(sql`CREATE TABLE \`__new__deadlines_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_case_id\` integer,
  	\`version_summary\` text NOT NULL,
  	\`version_set_by_id\` integer,
  	\`version_set_on\` text,
  	\`version_derived\` integer DEFAULT false,
  	\`version_due_on\` text NOT NULL,
  	\`version_met_by_id\` integer,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_deleted_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_set_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_met_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__deadlines_v\`("id", "parent_id", "version_case_id", "version_summary", "version_set_by_id", "version_set_on", "version_derived", "version_due_on", "version_met_by_id", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_summary", "version_set_by_id", "version_set_on", 0, "version_due_on", "version_met_by_id", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_deadlines_v\`;`)
  await db.run(sql`DROP TABLE \`_deadlines_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__deadlines_v\` RENAME TO \`_deadlines_v\`;`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_parent_idx\` ON \`_deadlines_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_case_idx\` ON \`_deadlines_v\` (\`version_case_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_set_by_idx\` ON \`_deadlines_v\` (\`version_set_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_met_by_idx\` ON \`_deadlines_v\` (\`version_met_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_updated_at_idx\` ON \`_deadlines_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_created_at_idx\` ON \`_deadlines_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_deleted_at_idx\` ON \`_deadlines_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_created_at_idx\` ON \`_deadlines_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_updated_at_idx\` ON \`_deadlines_v\` (\`updated_at\`);`)
  await db.run(sql`ALTER TABLE \`matters\` ADD \`status\` text DEFAULT 'open';`)
  await db.run(sql`ALTER TABLE \`matters\` ADD \`outcome_id\` integer REFERENCES terms(id);`)
  await db.run(sql`ALTER TABLE \`matters\` ADD \`outcome_on\` text;`)
  await db.run(sql`CREATE INDEX \`matters_outcome_idx\` ON \`matters\` (\`outcome_id\`);`)
  await db.run(sql`ALTER TABLE \`_matters_v\` ADD \`version_status\` text DEFAULT 'open';`)
  await db.run(sql`ALTER TABLE \`_matters_v\` ADD \`version_outcome_id\` integer REFERENCES terms(id);`)
  await db.run(sql`ALTER TABLE \`_matters_v\` ADD \`version_outcome_on\` text;`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_outcome_idx\` ON \`_matters_v\` (\`version_outcome_id\`);`)
  await db.run(sql`ALTER TABLE \`deadlines_rels\` ADD \`people_id\` integer REFERENCES people(id);`)
  await db.run(sql`ALTER TABLE \`deadlines_rels\` ADD \`bodies_id\` integer REFERENCES bodies(id);`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_people_id_idx\` ON \`deadlines_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_bodies_id_idx\` ON \`deadlines_rels\` (\`bodies_id\`);`)
  await db.run(sql`ALTER TABLE \`_deadlines_v_rels\` ADD \`people_id\` integer REFERENCES people(id);`)
  await db.run(sql`ALTER TABLE \`_deadlines_v_rels\` ADD \`bodies_id\` integer REFERENCES bodies(id);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_people_id_idx\` ON \`_deadlines_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_bodies_id_idx\` ON \`_deadlines_v_rels\` (\`bodies_id\`);`)
  await restoreLinkedRows()
  await db.run(sql`INSERT INTO \`deadlines_rels\` ("order", "parent_id", "path", "bodies_id") SELECT NULL, k.\`id\`, 'owedBy', m.\`body_id\` FROM \`__keep_deadline_owed_by\` k JOIN \`deadlines_rels\` r ON r.\`parent_id\` = k.\`id\` AND r.\`path\` = 'matter' AND r.\`order\` = 1 JOIN \`matters\` m ON m.\`id\` = r.\`matters_id\` WHERE k.\`owed_by\` = 'body';`)
  await db.run(sql`INSERT INTO \`_deadlines_v_rels\` ("order", "parent_id", "path", "bodies_id") SELECT NULL, k.\`id\`, 'version.owedBy', m.\`body_id\` FROM \`__keep_deadline_version_owed_by\` k JOIN \`_deadlines_v_rels\` r ON r.\`parent_id\` = k.\`id\` AND r.\`path\` = 'version.matter' AND r.\`order\` = 1 JOIN \`matters\` m ON m.\`id\` = r.\`matters_id\` WHERE k.\`version_owed_by\` = 'body';`)
  await db.run(sql`DROP TABLE \`__keep_deadline_owed_by\`;`)
  await db.run(sql`DROP TABLE \`__keep_deadline_version_owed_by\`;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const restoreLinkedRows = await keepLinkedRows(db, [
    'matters',
    '_matters_v',
    'deadlines',
    'deadlines_rels',
    '_deadlines_v',
    '_deadlines_v_rels',
  ])
  await db.run(sql`DROP TABLE \`matters_texts\`;`)
  await db.run(sql`DROP TABLE \`_matters_v_texts\`;`)
  await db.run(sql`DROP TABLE \`deadlines_citations\`;`)
  await db.run(sql`DROP TABLE \`_deadlines_v_version_citations\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_matters\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`reference\` text NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text NOT NULL,
  	\`body_id\` integer NOT NULL,
  	\`parent_id\` integer,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`deleted_at\` text,
  	FOREIGN KEY (\`case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`body_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_matters\`("id", "case_id", "reference", "title", "kind", "body_id", "parent_id", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "reference", "title", "kind", "body_id", "parent_id", "updated_at", "created_at", "deleted_at" FROM \`matters\`;`)
  await db.run(sql`DROP TABLE \`matters\`;`)
  await db.run(sql`ALTER TABLE \`__new_matters\` RENAME TO \`matters\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`matters_case_idx\` ON \`matters\` (\`case_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`matters_reference_idx\` ON \`matters\` (\`reference\`);`)
  await db.run(sql`CREATE INDEX \`matters_body_idx\` ON \`matters\` (\`body_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_parent_idx\` ON \`matters\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_updated_at_idx\` ON \`matters\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`matters_created_at_idx\` ON \`matters\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`matters_deleted_at_idx\` ON \`matters\` (\`deleted_at\`);`)
  await db.run(sql`CREATE TABLE \`__new__matters_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_case_id\` integer,
  	\`version_reference\` text NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text NOT NULL,
  	\`version_body_id\` integer NOT NULL,
  	\`version_parent_id\` integer,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_deleted_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_body_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__matters_v\`("id", "parent_id", "version_case_id", "version_reference", "version_title", "version_kind", "version_body_id", "version_parent_id", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_reference", "version_title", "version_kind", "version_body_id", "version_parent_id", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_matters_v\`;`)
  await db.run(sql`DROP TABLE \`_matters_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__matters_v\` RENAME TO \`_matters_v\`;`)
  await db.run(sql`CREATE INDEX \`_matters_v_parent_idx\` ON \`_matters_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_case_idx\` ON \`_matters_v\` (\`version_case_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_reference_idx\` ON \`_matters_v\` (\`version_reference\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_body_idx\` ON \`_matters_v\` (\`version_body_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_parent_idx\` ON \`_matters_v\` (\`version_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_updated_at_idx\` ON \`_matters_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_created_at_idx\` ON \`_matters_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_deleted_at_idx\` ON \`_matters_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_created_at_idx\` ON \`_matters_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_updated_at_idx\` ON \`_matters_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`__new_deadlines_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`matters_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`matters_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_deadlines_rels\`("id", "order", "parent_id", "path", "matters_id") SELECT "id", "order", "parent_id", "path", "matters_id" FROM \`deadlines_rels\`;`)
  await db.run(sql`DROP TABLE \`deadlines_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_deadlines_rels\` RENAME TO \`deadlines_rels\`;`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_order_idx\` ON \`deadlines_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_parent_idx\` ON \`deadlines_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_path_idx\` ON \`deadlines_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_matters_id_idx\` ON \`deadlines_rels\` (\`matters_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__deadlines_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`matters_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_deadlines_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`matters_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new__deadlines_v_rels\`("id", "order", "parent_id", "path", "matters_id") SELECT "id", "order", "parent_id", "path", "matters_id" FROM \`_deadlines_v_rels\`;`)
  await db.run(sql`DROP TABLE \`_deadlines_v_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new__deadlines_v_rels\` RENAME TO \`_deadlines_v_rels\`;`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_order_idx\` ON \`_deadlines_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_parent_idx\` ON \`_deadlines_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_path_idx\` ON \`_deadlines_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_matters_id_idx\` ON \`_deadlines_v_rels\` (\`matters_id\`);`)
  await db.run(sql`CREATE TABLE \`__new_deadlines\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`summary\` text NOT NULL,
  	\`owed_by\` text NOT NULL,
  	\`set_by_id\` integer NOT NULL,
  	\`set_on\` text NOT NULL,
  	\`due_on\` text NOT NULL,
  	\`met_by_id\` integer,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`deleted_at\` text,
  	FOREIGN KEY (\`case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`set_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`met_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_deadlines\`("id", "case_id", "summary", "owed_by", "set_by_id", "set_on", "due_on", "met_by_id", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "summary", "owed_by", "set_by_id", "set_on", "due_on", "met_by_id", "updated_at", "created_at", "deleted_at" FROM \`deadlines\`;`)
  await db.run(sql`DROP TABLE \`deadlines\`;`)
  await db.run(sql`ALTER TABLE \`__new_deadlines\` RENAME TO \`deadlines\`;`)
  await db.run(sql`CREATE INDEX \`deadlines_case_idx\` ON \`deadlines\` (\`case_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_set_by_idx\` ON \`deadlines\` (\`set_by_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_met_by_idx\` ON \`deadlines\` (\`met_by_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_updated_at_idx\` ON \`deadlines\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_created_at_idx\` ON \`deadlines\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_deleted_at_idx\` ON \`deadlines\` (\`deleted_at\`);`)
  await db.run(sql`CREATE TABLE \`__new__deadlines_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_case_id\` integer,
  	\`version_summary\` text NOT NULL,
  	\`version_owed_by\` text NOT NULL,
  	\`version_set_by_id\` integer NOT NULL,
  	\`version_set_on\` text NOT NULL,
  	\`version_due_on\` text NOT NULL,
  	\`version_met_by_id\` integer,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_deleted_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_set_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_met_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__deadlines_v\`("id", "parent_id", "version_case_id", "version_summary", "version_owed_by", "version_set_by_id", "version_set_on", "version_due_on", "version_met_by_id", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_summary", "version_owed_by", "version_set_by_id", "version_set_on", "version_due_on", "version_met_by_id", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_deadlines_v\`;`)
  await db.run(sql`DROP TABLE \`_deadlines_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__deadlines_v\` RENAME TO \`_deadlines_v\`;`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_parent_idx\` ON \`_deadlines_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_case_idx\` ON \`_deadlines_v\` (\`version_case_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_set_by_idx\` ON \`_deadlines_v\` (\`version_set_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_met_by_idx\` ON \`_deadlines_v\` (\`version_met_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_updated_at_idx\` ON \`_deadlines_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_created_at_idx\` ON \`_deadlines_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_deleted_at_idx\` ON \`_deadlines_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_created_at_idx\` ON \`_deadlines_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_updated_at_idx\` ON \`_deadlines_v\` (\`updated_at\`);`)
  await restoreLinkedRows()
}
