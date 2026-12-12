import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'
import { keepLinkedRows } from '../db/keepLinkedRows'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  // Rebuilding matters would drop or empty every row that links to one, so keep them.
  const restoreLinkedRows = await keepLinkedRows(db, ['matters', '_matters_v'])
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_matters\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`audience\` text DEFAULT 'everyone',
  	\`reference\` text,
  	\`title\` text NOT NULL,
  	\`kind\` text NOT NULL,
  	\`body_id\` integer NOT NULL,
  	\`parent_id\` integer,
  	\`status\` text DEFAULT 'open',
  	\`outcome_id\` integer,
  	\`outcome_on\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`deleted_at\` text,
  	FOREIGN KEY (\`case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`body_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`outcome_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_matters\`("id", "case_id", "audience", "reference", "title", "kind", "body_id", "parent_id", "status", "outcome_id", "outcome_on", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "audience", "reference", "title", "kind", "body_id", "parent_id", "status", "outcome_id", "outcome_on", "updated_at", "created_at", "deleted_at" FROM \`matters\`;`)
  await db.run(sql`DROP TABLE \`matters\`;`)
  await db.run(sql`ALTER TABLE \`__new_matters\` RENAME TO \`matters\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`matters_case_idx\` ON \`matters\` (\`case_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`matters_reference_idx\` ON \`matters\` (\`reference\`);`)
  await db.run(sql`CREATE INDEX \`matters_body_idx\` ON \`matters\` (\`body_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_parent_idx\` ON \`matters\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_outcome_idx\` ON \`matters\` (\`outcome_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_updated_at_idx\` ON \`matters\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`matters_created_at_idx\` ON \`matters\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`matters_deleted_at_idx\` ON \`matters\` (\`deleted_at\`);`)
  await db.run(sql`CREATE TABLE \`__new__matters_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_case_id\` integer,
  	\`version_audience\` text DEFAULT 'everyone',
  	\`version_reference\` text,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text NOT NULL,
  	\`version_body_id\` integer NOT NULL,
  	\`version_parent_id\` integer,
  	\`version_status\` text DEFAULT 'open',
  	\`version_outcome_id\` integer,
  	\`version_outcome_on\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_deleted_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_body_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_outcome_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__matters_v\`("id", "parent_id", "version_case_id", "version_audience", "version_reference", "version_title", "version_kind", "version_body_id", "version_parent_id", "version_status", "version_outcome_id", "version_outcome_on", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_audience", "version_reference", "version_title", "version_kind", "version_body_id", "version_parent_id", "version_status", "version_outcome_id", "version_outcome_on", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_matters_v\`;`)
  await db.run(sql`DROP TABLE \`_matters_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__matters_v\` RENAME TO \`_matters_v\`;`)
  await db.run(sql`CREATE INDEX \`_matters_v_parent_idx\` ON \`_matters_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_case_idx\` ON \`_matters_v\` (\`version_case_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_reference_idx\` ON \`_matters_v\` (\`version_reference\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_body_idx\` ON \`_matters_v\` (\`version_body_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_parent_idx\` ON \`_matters_v\` (\`version_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_outcome_idx\` ON \`_matters_v\` (\`version_outcome_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_updated_at_idx\` ON \`_matters_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_created_at_idx\` ON \`_matters_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_deleted_at_idx\` ON \`_matters_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_created_at_idx\` ON \`_matters_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_updated_at_idx\` ON \`_matters_v\` (\`updated_at\`);`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await restoreLinkedRows()
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // The old schema needs a reference on every matter: give the unnumbered ones their label.
  await db.run(sql`UPDATE \`matters\` SET \`reference\` = 'Matter #' || \`id\` WHERE \`reference\` IS NULL;`)
  await db.run(
    sql`UPDATE \`_matters_v\` SET \`version_reference\` = 'Matter #' || \`parent_id\` WHERE \`version_reference\` IS NULL;`,
  )
  const restoreLinkedRows = await keepLinkedRows(db, ['matters', '_matters_v'])
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_matters\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`audience\` text DEFAULT 'everyone',
  	\`reference\` text NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text NOT NULL,
  	\`body_id\` integer NOT NULL,
  	\`parent_id\` integer,
  	\`status\` text DEFAULT 'open',
  	\`outcome_id\` integer,
  	\`outcome_on\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`deleted_at\` text,
  	FOREIGN KEY (\`case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`body_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`outcome_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_matters\`("id", "case_id", "audience", "reference", "title", "kind", "body_id", "parent_id", "status", "outcome_id", "outcome_on", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "audience", "reference", "title", "kind", "body_id", "parent_id", "status", "outcome_id", "outcome_on", "updated_at", "created_at", "deleted_at" FROM \`matters\`;`)
  await db.run(sql`DROP TABLE \`matters\`;`)
  await db.run(sql`ALTER TABLE \`__new_matters\` RENAME TO \`matters\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`matters_case_idx\` ON \`matters\` (\`case_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`matters_reference_idx\` ON \`matters\` (\`reference\`);`)
  await db.run(sql`CREATE INDEX \`matters_body_idx\` ON \`matters\` (\`body_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_parent_idx\` ON \`matters\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_outcome_idx\` ON \`matters\` (\`outcome_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_updated_at_idx\` ON \`matters\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`matters_created_at_idx\` ON \`matters\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`matters_deleted_at_idx\` ON \`matters\` (\`deleted_at\`);`)
  await db.run(sql`CREATE TABLE \`__new__matters_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_case_id\` integer,
  	\`version_audience\` text DEFAULT 'everyone',
  	\`version_reference\` text NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text NOT NULL,
  	\`version_body_id\` integer NOT NULL,
  	\`version_parent_id\` integer,
  	\`version_status\` text DEFAULT 'open',
  	\`version_outcome_id\` integer,
  	\`version_outcome_on\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_deleted_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_body_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_outcome_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__matters_v\`("id", "parent_id", "version_case_id", "version_audience", "version_reference", "version_title", "version_kind", "version_body_id", "version_parent_id", "version_status", "version_outcome_id", "version_outcome_on", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_audience", "version_reference", "version_title", "version_kind", "version_body_id", "version_parent_id", "version_status", "version_outcome_id", "version_outcome_on", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_matters_v\`;`)
  await db.run(sql`DROP TABLE \`_matters_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__matters_v\` RENAME TO \`_matters_v\`;`)
  await db.run(sql`CREATE INDEX \`_matters_v_parent_idx\` ON \`_matters_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_case_idx\` ON \`_matters_v\` (\`version_case_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_reference_idx\` ON \`_matters_v\` (\`version_reference\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_body_idx\` ON \`_matters_v\` (\`version_body_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_parent_idx\` ON \`_matters_v\` (\`version_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_outcome_idx\` ON \`_matters_v\` (\`version_outcome_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_updated_at_idx\` ON \`_matters_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_created_at_idx\` ON \`_matters_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_deleted_at_idx\` ON \`_matters_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_created_at_idx\` ON \`_matters_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_updated_at_idx\` ON \`_matters_v\` (\`updated_at\`);`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await restoreLinkedRows()
}
