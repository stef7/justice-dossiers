import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'
import { keepLinkedRows } from '../db/keepLinkedRows'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  // Keep each record's one matter, to copy into the new list of matters below.
  await db.run(sql`CREATE TABLE \`__keep_source_matters\` AS SELECT \`id\`, \`matter_id\` FROM \`sources\`;`)
  await db.run(sql`CREATE TABLE \`__keep_source_version_matters\` AS SELECT \`id\`, \`version_matter_id\` FROM \`_sources_v\`;`)
  await db.run(sql`CREATE TABLE \`__keep_deadline_version_matters\` AS SELECT \`id\`, \`version_matter_id\` FROM \`_deadlines_v\`;`)
  await db.run(sql`CREATE TABLE \`__keep_deadline_matters\` AS SELECT \`id\`, \`matter_id\` FROM \`deadlines\`;`)
  const restoreLinkedRows = await keepLinkedRows(db, ['sources', '_sources_v', 'deadlines', '_deadlines_v'])
  await db.run(sql`CREATE TABLE \`deadlines_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`matters_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`matters_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`deadlines_rels_order_idx\` ON \`deadlines_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_parent_idx\` ON \`deadlines_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_path_idx\` ON \`deadlines_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_rels_matters_id_idx\` ON \`deadlines_rels\` (\`matters_id\`);`)
  await db.run(sql`CREATE TABLE \`_deadlines_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`matters_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_deadlines_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`matters_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_order_idx\` ON \`_deadlines_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_parent_idx\` ON \`_deadlines_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_path_idx\` ON \`_deadlines_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_rels_matters_id_idx\` ON \`_deadlines_v_rels\` (\`matters_id\`);`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_sources\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`title\` text NOT NULL,
  	\`kind_id\` integer,
  	\`summary\` text,
  	\`date_precision\` text DEFAULT 'exact',
  	\`occurred_at\` text,
  	\`occurred_by\` text,
  	\`date_basis_id\` integer,
  	\`document_date\` text,
  	\`direction\` text NOT NULL,
  	\`channel\` text,
  	\`file_id\` integer,
  	\`part_of_id\` integer,
  	\`pages\` text,
  	\`sha256\` text,
  	\`text\` text,
  	\`url\` text,
  	\`fidelity_id\` integer,
  	\`provenance_method_id\` integer,
  	\`provenance_link\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`deleted_at\` text,
  	FOREIGN KEY (\`case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`kind_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`date_basis_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`file_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`part_of_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`fidelity_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provenance_method_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_sources\`("id", "case_id", "title", "kind_id", "summary", "date_precision", "occurred_at", "occurred_by", "date_basis_id", "document_date", "direction", "channel", "file_id", "part_of_id", "pages", "sha256", "text", "url", "fidelity_id", "provenance_method_id", "provenance_link", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "title", "kind_id", "summary", "date_precision", "occurred_at", "occurred_by", "date_basis_id", "document_date", "direction", "channel", "file_id", NULL, NULL, "sha256", "text", "url", "fidelity_id", "provenance_method_id", "provenance_link", "updated_at", "created_at", "deleted_at" FROM \`sources\`;`)
  await db.run(sql`DROP TABLE \`sources\`;`)
  await db.run(sql`ALTER TABLE \`__new_sources\` RENAME TO \`sources\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`sources_case_idx\` ON \`sources\` (\`case_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_kind_idx\` ON \`sources\` (\`kind_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_date_basis_idx\` ON \`sources\` (\`date_basis_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_file_idx\` ON \`sources\` (\`file_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_part_of_idx\` ON \`sources\` (\`part_of_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_sha256_idx\` ON \`sources\` (\`sha256\`);`)
  await db.run(sql`CREATE INDEX \`sources_fidelity_idx\` ON \`sources\` (\`fidelity_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_provenance_method_idx\` ON \`sources\` (\`provenance_method_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_updated_at_idx\` ON \`sources\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`sources_created_at_idx\` ON \`sources\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`sources_deleted_at_idx\` ON \`sources\` (\`deleted_at\`);`)
  await db.run(sql`CREATE TABLE \`__new__sources_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_case_id\` integer,
  	\`version_title\` text NOT NULL,
  	\`version_kind_id\` integer,
  	\`version_summary\` text,
  	\`version_date_precision\` text DEFAULT 'exact',
  	\`version_occurred_at\` text,
  	\`version_occurred_by\` text,
  	\`version_date_basis_id\` integer,
  	\`version_document_date\` text,
  	\`version_direction\` text NOT NULL,
  	\`version_channel\` text,
  	\`version_file_id\` integer,
  	\`version_part_of_id\` integer,
  	\`version_pages\` text,
  	\`version_sha256\` text,
  	\`version_text\` text,
  	\`version_url\` text,
  	\`version_fidelity_id\` integer,
  	\`version_provenance_method_id\` integer,
  	\`version_provenance_link\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_deleted_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_kind_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_date_basis_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_file_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_part_of_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_fidelity_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_provenance_method_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__sources_v\`("id", "parent_id", "version_case_id", "version_title", "version_kind_id", "version_summary", "version_date_precision", "version_occurred_at", "version_occurred_by", "version_date_basis_id", "version_document_date", "version_direction", "version_channel", "version_file_id", "version_part_of_id", "version_pages", "version_sha256", "version_text", "version_url", "version_fidelity_id", "version_provenance_method_id", "version_provenance_link", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_title", "version_kind_id", "version_summary", "version_date_precision", "version_occurred_at", "version_occurred_by", "version_date_basis_id", "version_document_date", "version_direction", "version_channel", "version_file_id", NULL, NULL, "version_sha256", "version_text", "version_url", "version_fidelity_id", "version_provenance_method_id", "version_provenance_link", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_sources_v\`;`)
  await db.run(sql`DROP TABLE \`_sources_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__sources_v\` RENAME TO \`_sources_v\`;`)
  await db.run(sql`CREATE INDEX \`_sources_v_parent_idx\` ON \`_sources_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_case_idx\` ON \`_sources_v\` (\`version_case_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_kind_idx\` ON \`_sources_v\` (\`version_kind_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_date_basis_idx\` ON \`_sources_v\` (\`version_date_basis_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_file_idx\` ON \`_sources_v\` (\`version_file_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_part_of_idx\` ON \`_sources_v\` (\`version_part_of_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_sha256_idx\` ON \`_sources_v\` (\`version_sha256\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_fidelity_idx\` ON \`_sources_v\` (\`version_fidelity_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_provenance_method_idx\` ON \`_sources_v\` (\`version_provenance_method_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_updated_at_idx\` ON \`_sources_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_created_at_idx\` ON \`_sources_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_deleted_at_idx\` ON \`_sources_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_created_at_idx\` ON \`_sources_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_updated_at_idx\` ON \`_sources_v\` (\`updated_at\`);`)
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
  await db.run(sql`ALTER TABLE \`sources_rels\` ADD \`matters_id\` integer REFERENCES matters(id);`)
  await db.run(sql`CREATE INDEX \`sources_rels_matters_id_idx\` ON \`sources_rels\` (\`matters_id\`);`)
  await db.run(sql`ALTER TABLE \`_sources_v_rels\` ADD \`matters_id\` integer REFERENCES matters(id);`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_matters_id_idx\` ON \`_sources_v_rels\` (\`matters_id\`);`)
  await restoreLinkedRows()
  await db.run(sql`INSERT INTO \`sources_rels\` ("order", "parent_id", "path", "matters_id") SELECT 1, \`id\`, 'matter', \`matter_id\` FROM \`__keep_source_matters\` WHERE \`matter_id\` IS NOT NULL;`)
  await db.run(sql`INSERT INTO \`deadlines_rels\` ("order", "parent_id", "path", "matters_id") SELECT 1, \`id\`, 'matter', \`matter_id\` FROM \`__keep_deadline_matters\` WHERE \`matter_id\` IS NOT NULL;`)
  await db.run(sql`INSERT INTO \`_sources_v_rels\` ("order", "parent_id", "path", "matters_id") SELECT 1, \`id\`, 'version.matter', \`version_matter_id\` FROM \`__keep_source_version_matters\` WHERE \`version_matter_id\` IS NOT NULL;`)
  await db.run(sql`INSERT INTO \`_deadlines_v_rels\` ("order", "parent_id", "path", "matters_id") SELECT 1, \`id\`, 'version.matter', \`version_matter_id\` FROM \`__keep_deadline_version_matters\` WHERE \`version_matter_id\` IS NOT NULL;`)
  await db.run(sql`DROP TABLE \`__keep_source_version_matters\`;`)
  await db.run(sql`DROP TABLE \`__keep_deadline_version_matters\`;`)
  await db.run(sql`DROP TABLE \`__keep_source_matters\`;`)
  await db.run(sql`DROP TABLE \`__keep_deadline_matters\`;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const restoreLinkedRows = await keepLinkedRows(db, ['sources', 'sources_rels', '_sources_v', '_sources_v_rels'])
  await db.run(sql`DROP TABLE \`deadlines_rels\`;`)
  await db.run(sql`DROP TABLE \`_deadlines_v_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_sources\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`title\` text NOT NULL,
  	\`kind_id\` integer,
  	\`summary\` text,
  	\`matter_id\` integer NOT NULL,
  	\`date_precision\` text DEFAULT 'exact',
  	\`occurred_at\` text,
  	\`occurred_by\` text,
  	\`date_basis_id\` integer,
  	\`document_date\` text,
  	\`direction\` text NOT NULL,
  	\`channel\` text,
  	\`file_id\` integer,
  	\`sha256\` text,
  	\`text\` text,
  	\`url\` text,
  	\`fidelity_id\` integer,
  	\`provenance_method_id\` integer,
  	\`provenance_link\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`deleted_at\` text,
  	FOREIGN KEY (\`case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`kind_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`matter_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`date_basis_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`file_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`fidelity_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provenance_method_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_sources\`("id", "case_id", "title", "kind_id", "summary", "matter_id", "date_precision", "occurred_at", "occurred_by", "date_basis_id", "document_date", "direction", "channel", "file_id", "sha256", "text", "url", "fidelity_id", "provenance_method_id", "provenance_link", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "title", "kind_id", "summary", "matter_id", "date_precision", "occurred_at", "occurred_by", "date_basis_id", "document_date", "direction", "channel", "file_id", "sha256", "text", "url", "fidelity_id", "provenance_method_id", "provenance_link", "updated_at", "created_at", "deleted_at" FROM \`sources\`;`)
  await db.run(sql`DROP TABLE \`sources\`;`)
  await db.run(sql`ALTER TABLE \`__new_sources\` RENAME TO \`sources\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`sources_case_idx\` ON \`sources\` (\`case_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_kind_idx\` ON \`sources\` (\`kind_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_matter_idx\` ON \`sources\` (\`matter_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_date_basis_idx\` ON \`sources\` (\`date_basis_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_file_idx\` ON \`sources\` (\`file_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`sources_sha256_idx\` ON \`sources\` (\`sha256\`);`)
  await db.run(sql`CREATE INDEX \`sources_fidelity_idx\` ON \`sources\` (\`fidelity_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_provenance_method_idx\` ON \`sources\` (\`provenance_method_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_updated_at_idx\` ON \`sources\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`sources_created_at_idx\` ON \`sources\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`sources_deleted_at_idx\` ON \`sources\` (\`deleted_at\`);`)
  await db.run(sql`CREATE TABLE \`__new_sources_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`people_id\` integer,
  	\`bodies_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`bodies_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_sources_rels\`("id", "order", "parent_id", "path", "people_id", "bodies_id") SELECT "id", "order", "parent_id", "path", "people_id", "bodies_id" FROM \`sources_rels\`;`)
  await db.run(sql`DROP TABLE \`sources_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_sources_rels\` RENAME TO \`sources_rels\`;`)
  await db.run(sql`CREATE INDEX \`sources_rels_order_idx\` ON \`sources_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`sources_rels_parent_idx\` ON \`sources_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_rels_path_idx\` ON \`sources_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`sources_rels_people_id_idx\` ON \`sources_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_rels_bodies_id_idx\` ON \`sources_rels\` (\`bodies_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__sources_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_case_id\` integer,
  	\`version_title\` text NOT NULL,
  	\`version_kind_id\` integer,
  	\`version_summary\` text,
  	\`version_matter_id\` integer NOT NULL,
  	\`version_date_precision\` text DEFAULT 'exact',
  	\`version_occurred_at\` text,
  	\`version_occurred_by\` text,
  	\`version_date_basis_id\` integer,
  	\`version_document_date\` text,
  	\`version_direction\` text NOT NULL,
  	\`version_channel\` text,
  	\`version_file_id\` integer,
  	\`version_sha256\` text,
  	\`version_text\` text,
  	\`version_url\` text,
  	\`version_fidelity_id\` integer,
  	\`version_provenance_method_id\` integer,
  	\`version_provenance_link\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_deleted_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_case_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_kind_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_matter_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_date_basis_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_file_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_fidelity_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_provenance_method_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__sources_v\`("id", "parent_id", "version_case_id", "version_title", "version_kind_id", "version_summary", "version_matter_id", "version_date_precision", "version_occurred_at", "version_occurred_by", "version_date_basis_id", "version_document_date", "version_direction", "version_channel", "version_file_id", "version_sha256", "version_text", "version_url", "version_fidelity_id", "version_provenance_method_id", "version_provenance_link", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_title", "version_kind_id", "version_summary", "version_matter_id", "version_date_precision", "version_occurred_at", "version_occurred_by", "version_date_basis_id", "version_document_date", "version_direction", "version_channel", "version_file_id", "version_sha256", "version_text", "version_url", "version_fidelity_id", "version_provenance_method_id", "version_provenance_link", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_sources_v\`;`)
  await db.run(sql`DROP TABLE \`_sources_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__sources_v\` RENAME TO \`_sources_v\`;`)
  await db.run(sql`CREATE INDEX \`_sources_v_parent_idx\` ON \`_sources_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_case_idx\` ON \`_sources_v\` (\`version_case_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_kind_idx\` ON \`_sources_v\` (\`version_kind_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_matter_idx\` ON \`_sources_v\` (\`version_matter_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_date_basis_idx\` ON \`_sources_v\` (\`version_date_basis_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_file_idx\` ON \`_sources_v\` (\`version_file_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_sha256_idx\` ON \`_sources_v\` (\`version_sha256\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_fidelity_idx\` ON \`_sources_v\` (\`version_fidelity_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_provenance_method_idx\` ON \`_sources_v\` (\`version_provenance_method_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_updated_at_idx\` ON \`_sources_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_created_at_idx\` ON \`_sources_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_deleted_at_idx\` ON \`_sources_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_created_at_idx\` ON \`_sources_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_updated_at_idx\` ON \`_sources_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`__new__sources_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`people_id\` integer,
  	\`bodies_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_sources_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`bodies_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new__sources_v_rels\`("id", "order", "parent_id", "path", "people_id", "bodies_id") SELECT "id", "order", "parent_id", "path", "people_id", "bodies_id" FROM \`_sources_v_rels\`;`)
  await db.run(sql`DROP TABLE \`_sources_v_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new__sources_v_rels\` RENAME TO \`_sources_v_rels\`;`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_order_idx\` ON \`_sources_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_parent_idx\` ON \`_sources_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_path_idx\` ON \`_sources_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_people_id_idx\` ON \`_sources_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_bodies_id_idx\` ON \`_sources_v_rels\` (\`bodies_id\`);`)
  await db.run(sql`ALTER TABLE \`deadlines\` ADD \`matter_id\` integer NOT NULL REFERENCES matters(id);`)
  await db.run(sql`CREATE INDEX \`deadlines_matter_idx\` ON \`deadlines\` (\`matter_id\`);`)
  await db.run(sql`ALTER TABLE \`_deadlines_v\` ADD \`version_matter_id\` integer NOT NULL REFERENCES matters(id);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_matter_idx\` ON \`_deadlines_v\` (\`version_matter_id\`);`)
  await restoreLinkedRows()
}
