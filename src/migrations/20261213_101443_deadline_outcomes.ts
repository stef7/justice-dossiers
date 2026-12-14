import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'
import { keepLinkedRows } from '../db/keepLinkedRows'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`deadlines\` ADD \`replaced_by_id\` integer REFERENCES deadlines(id);`)
  await db.run(sql`ALTER TABLE \`deadlines\` ADD \`closed_as\` text;`)
  await db.run(sql`CREATE INDEX \`deadlines_replaced_by_idx\` ON \`deadlines\` (\`replaced_by_id\`);`)
  await db.run(sql`ALTER TABLE \`_deadlines_v\` ADD \`version_replaced_by_id\` integer REFERENCES deadlines(id);`)
  await db.run(sql`ALTER TABLE \`_deadlines_v\` ADD \`version_closed_as\` text;`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_replaced_by_idx\` ON \`_deadlines_v\` (\`version_replaced_by_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const restoreLinkedRows = await keepLinkedRows(db, ['deadlines', '_deadlines_v'])
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_deadlines\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`audience\` text DEFAULT 'everyone',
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
  await db.run(sql`INSERT INTO \`__new_deadlines\`("id", "case_id", "audience", "summary", "set_by_id", "set_on", "derived", "due_on", "met_by_id", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "audience", "summary", "set_by_id", "set_on", "derived", "due_on", "met_by_id", "updated_at", "created_at", "deleted_at" FROM \`deadlines\`;`)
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
  	\`version_audience\` text DEFAULT 'everyone',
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
  await db.run(sql`INSERT INTO \`__new__deadlines_v\`("id", "parent_id", "version_case_id", "version_audience", "version_summary", "version_set_by_id", "version_set_on", "version_derived", "version_due_on", "version_met_by_id", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_audience", "version_summary", "version_set_by_id", "version_set_on", "version_derived", "version_due_on", "version_met_by_id", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_deadlines_v\`;`)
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
