import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'
import { keepLinkedRows } from '../db/keepLinkedRows'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  const restoreLinkedRows = await keepLinkedRows(db, ['sources', '_sources_v'])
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
  await db.run(sql`INSERT INTO \`__new_sources\`("id", "case_id", "title", "kind_id", "summary", "matter_id", "date_precision", "occurred_at", "occurred_by", "date_basis_id", "document_date", "direction", "channel", "file_id", "sha256", "text", "url", "fidelity_id", "provenance_method_id", "provenance_link", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "title", "kind_id", "summary", "matter_id", 'exact', "occurred_at", NULL, NULL, NULL, "direction", "channel", "file_id", "sha256", "text", "url", "fidelity_id", "provenance_method_id", "provenance_link", "updated_at", "created_at", "deleted_at" FROM \`sources\`;`)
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
  await db.run(sql`INSERT INTO \`__new__sources_v\`("id", "parent_id", "version_case_id", "version_title", "version_kind_id", "version_summary", "version_matter_id", "version_date_precision", "version_occurred_at", "version_occurred_by", "version_date_basis_id", "version_document_date", "version_direction", "version_channel", "version_file_id", "version_sha256", "version_text", "version_url", "version_fidelity_id", "version_provenance_method_id", "version_provenance_link", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_title", "version_kind_id", "version_summary", "version_matter_id", 'exact', "version_occurred_at", NULL, NULL, NULL, "version_direction", "version_channel", "version_file_id", "version_sha256", "version_text", "version_url", "version_fidelity_id", "version_provenance_method_id", "version_provenance_link", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_sources_v\`;`)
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
  await restoreLinkedRows()
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const restoreLinkedRows = await keepLinkedRows(db, ['sources', '_sources_v'])
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_sources\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`case_id\` integer,
  	\`title\` text NOT NULL,
  	\`kind_id\` integer,
  	\`summary\` text,
  	\`matter_id\` integer NOT NULL,
  	\`occurred_at\` text NOT NULL,
  	\`direction\` text NOT NULL,
  	\`channel\` text NOT NULL,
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
  	FOREIGN KEY (\`file_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`fidelity_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provenance_method_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_sources\`("id", "case_id", "title", "kind_id", "summary", "matter_id", "occurred_at", "direction", "channel", "file_id", "sha256", "text", "url", "fidelity_id", "provenance_method_id", "provenance_link", "updated_at", "created_at", "deleted_at") SELECT "id", "case_id", "title", "kind_id", "summary", "matter_id", "occurred_at", "direction", "channel", "file_id", "sha256", "text", "url", "fidelity_id", "provenance_method_id", "provenance_link", "updated_at", "created_at", "deleted_at" FROM \`sources\`;`)
  await db.run(sql`DROP TABLE \`sources\`;`)
  await db.run(sql`ALTER TABLE \`__new_sources\` RENAME TO \`sources\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`sources_case_idx\` ON \`sources\` (\`case_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_kind_idx\` ON \`sources\` (\`kind_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_matter_idx\` ON \`sources\` (\`matter_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_file_idx\` ON \`sources\` (\`file_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`sources_sha256_idx\` ON \`sources\` (\`sha256\`);`)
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
  	\`version_matter_id\` integer NOT NULL,
  	\`version_occurred_at\` text NOT NULL,
  	\`version_direction\` text NOT NULL,
  	\`version_channel\` text NOT NULL,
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
  	FOREIGN KEY (\`version_file_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_fidelity_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_provenance_method_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__sources_v\`("id", "parent_id", "version_case_id", "version_title", "version_kind_id", "version_summary", "version_matter_id", "version_occurred_at", "version_direction", "version_channel", "version_file_id", "version_sha256", "version_text", "version_url", "version_fidelity_id", "version_provenance_method_id", "version_provenance_link", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at") SELECT "id", "parent_id", "version_case_id", "version_title", "version_kind_id", "version_summary", "version_matter_id", "version_occurred_at", "version_direction", "version_channel", "version_file_id", "version_sha256", "version_text", "version_url", "version_fidelity_id", "version_provenance_method_id", "version_provenance_link", "version_updated_at", "version_created_at", "version_deleted_at", "created_at", "updated_at" FROM \`_sources_v\`;`)
  await db.run(sql`DROP TABLE \`_sources_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__sources_v\` RENAME TO \`_sources_v\`;`)
  await db.run(sql`CREATE INDEX \`_sources_v_parent_idx\` ON \`_sources_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_case_idx\` ON \`_sources_v\` (\`version_case_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_kind_idx\` ON \`_sources_v\` (\`version_kind_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_matter_idx\` ON \`_sources_v\` (\`version_matter_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_file_idx\` ON \`_sources_v\` (\`version_file_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_sha256_idx\` ON \`_sources_v\` (\`version_sha256\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_fidelity_idx\` ON \`_sources_v\` (\`version_fidelity_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_provenance_method_idx\` ON \`_sources_v\` (\`version_provenance_method_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_updated_at_idx\` ON \`_sources_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_created_at_idx\` ON \`_sources_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_deleted_at_idx\` ON \`_sources_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_created_at_idx\` ON \`_sources_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_updated_at_idx\` ON \`_sources_v\` (\`updated_at\`);`)
  await restoreLinkedRows()
}
