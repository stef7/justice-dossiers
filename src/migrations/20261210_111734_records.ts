import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`bodies\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`name\` text NOT NULL,
  	\`kind\` text NOT NULL,
  	\`short_name\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`bodies_name_idx\` ON \`bodies\` (\`name\`);`)
  await db.run(sql`CREATE INDEX \`bodies_updated_at_idx\` ON \`bodies\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`bodies_created_at_idx\` ON \`bodies\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`_bodies_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_name\` text NOT NULL,
  	\`version_kind\` text NOT NULL,
  	\`version_short_name\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_bodies_v_parent_idx\` ON \`_bodies_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_bodies_v_version_version_name_idx\` ON \`_bodies_v\` (\`version_name\`);`)
  await db.run(sql`CREATE INDEX \`_bodies_v_version_version_updated_at_idx\` ON \`_bodies_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_bodies_v_version_version_created_at_idx\` ON \`_bodies_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_bodies_v_created_at_idx\` ON \`_bodies_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_bodies_v_updated_at_idx\` ON \`_bodies_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`matters\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`reference\` text NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text NOT NULL,
  	\`body_id\` integer NOT NULL,
  	\`parent_id\` integer,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`body_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`matters_reference_idx\` ON \`matters\` (\`reference\`);`)
  await db.run(sql`CREATE INDEX \`matters_body_idx\` ON \`matters\` (\`body_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_parent_idx\` ON \`matters\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_updated_at_idx\` ON \`matters\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`matters_created_at_idx\` ON \`matters\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`_matters_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_reference\` text NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text NOT NULL,
  	\`version_body_id\` integer NOT NULL,
  	\`version_parent_id\` integer,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_body_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_matters_v_parent_idx\` ON \`_matters_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_reference_idx\` ON \`_matters_v\` (\`version_reference\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_body_idx\` ON \`_matters_v\` (\`version_body_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_parent_idx\` ON \`_matters_v\` (\`version_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_updated_at_idx\` ON \`_matters_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_created_at_idx\` ON \`_matters_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_created_at_idx\` ON \`_matters_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_updated_at_idx\` ON \`_matters_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`sources\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`title\` text NOT NULL,
  	\`matter_id\` integer NOT NULL,
  	\`occurred_at\` text NOT NULL,
  	\`direction\` text NOT NULL,
  	\`channel\` text NOT NULL,
  	\`counterpart_id\` integer,
  	\`file_id\` integer,
  	\`sha256\` text,
  	\`text\` text,
  	\`url\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`matter_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`counterpart_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`file_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`sources_matter_idx\` ON \`sources\` (\`matter_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_counterpart_idx\` ON \`sources\` (\`counterpart_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_file_idx\` ON \`sources\` (\`file_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`sources_sha256_idx\` ON \`sources\` (\`sha256\`);`)
  await db.run(sql`CREATE INDEX \`sources_updated_at_idx\` ON \`sources\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`sources_created_at_idx\` ON \`sources\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`_sources_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_title\` text NOT NULL,
  	\`version_matter_id\` integer NOT NULL,
  	\`version_occurred_at\` text NOT NULL,
  	\`version_direction\` text NOT NULL,
  	\`version_channel\` text NOT NULL,
  	\`version_counterpart_id\` integer,
  	\`version_file_id\` integer,
  	\`version_sha256\` text,
  	\`version_text\` text,
  	\`version_url\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_matter_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_counterpart_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_file_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_sources_v_parent_idx\` ON \`_sources_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_matter_idx\` ON \`_sources_v\` (\`version_matter_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_counterpart_idx\` ON \`_sources_v\` (\`version_counterpart_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_file_idx\` ON \`_sources_v\` (\`version_file_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_sha256_idx\` ON \`_sources_v\` (\`version_sha256\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_updated_at_idx\` ON \`_sources_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_created_at_idx\` ON \`_sources_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_created_at_idx\` ON \`_sources_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_updated_at_idx\` ON \`_sources_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`deadlines\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`summary\` text NOT NULL,
  	\`matter_id\` integer NOT NULL,
  	\`owed_by\` text NOT NULL,
  	\`set_by_id\` integer NOT NULL,
  	\`set_on\` text NOT NULL,
  	\`due_on\` text NOT NULL,
  	\`met_by_id\` integer,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`matter_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`set_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`met_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`deadlines_matter_idx\` ON \`deadlines\` (\`matter_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_set_by_idx\` ON \`deadlines\` (\`set_by_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_met_by_idx\` ON \`deadlines\` (\`met_by_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_updated_at_idx\` ON \`deadlines\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_created_at_idx\` ON \`deadlines\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`_deadlines_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_summary\` text NOT NULL,
  	\`version_matter_id\` integer NOT NULL,
  	\`version_owed_by\` text NOT NULL,
  	\`version_set_by_id\` integer NOT NULL,
  	\`version_set_on\` text NOT NULL,
  	\`version_due_on\` text NOT NULL,
  	\`version_met_by_id\` integer,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_matter_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_set_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_met_by_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_deadlines_v_parent_idx\` ON \`_deadlines_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_matter_idx\` ON \`_deadlines_v\` (\`version_matter_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_set_by_idx\` ON \`_deadlines_v\` (\`version_set_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_met_by_idx\` ON \`_deadlines_v\` (\`version_met_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_updated_at_idx\` ON \`_deadlines_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_created_at_idx\` ON \`_deadlines_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_created_at_idx\` ON \`_deadlines_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_updated_at_idx\` ON \`_deadlines_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`authorities\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`citation\` text NOT NULL,
  	\`kind\` text NOT NULL,
  	\`title\` text,
  	\`url\` text,
  	\`note\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`authorities_citation_idx\` ON \`authorities\` (\`citation\`);`)
  await db.run(sql`CREATE INDEX \`authorities_updated_at_idx\` ON \`authorities\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`authorities_created_at_idx\` ON \`authorities\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`_authorities_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_citation\` text NOT NULL,
  	\`version_kind\` text NOT NULL,
  	\`version_title\` text,
  	\`version_url\` text,
  	\`version_note\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_authorities_v_parent_idx\` ON \`_authorities_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_authorities_v_version_version_citation_idx\` ON \`_authorities_v\` (\`version_citation\`);`)
  await db.run(sql`CREATE INDEX \`_authorities_v_version_version_updated_at_idx\` ON \`_authorities_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_authorities_v_version_version_created_at_idx\` ON \`_authorities_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_authorities_v_created_at_idx\` ON \`_authorities_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_authorities_v_updated_at_idx\` ON \`_authorities_v\` (\`updated_at\`);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`bodies_id\` integer REFERENCES bodies(id);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`matters_id\` integer REFERENCES matters(id);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`sources_id\` integer REFERENCES sources(id);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`deadlines_id\` integer REFERENCES deadlines(id);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`authorities_id\` integer REFERENCES authorities(id);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_bodies_id_idx\` ON \`payload_locked_documents_rels\` (\`bodies_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_matters_id_idx\` ON \`payload_locked_documents_rels\` (\`matters_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_sources_id_idx\` ON \`payload_locked_documents_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_deadlines_id_idx\` ON \`payload_locked_documents_rels\` (\`deadlines_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_authorities_id_idx\` ON \`payload_locked_documents_rels\` (\`authorities_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`bodies\`;`)
  await db.run(sql`DROP TABLE \`_bodies_v\`;`)
  await db.run(sql`DROP TABLE \`matters\`;`)
  await db.run(sql`DROP TABLE \`_matters_v\`;`)
  await db.run(sql`DROP TABLE \`sources\`;`)
  await db.run(sql`DROP TABLE \`_sources_v\`;`)
  await db.run(sql`DROP TABLE \`deadlines\`;`)
  await db.run(sql`DROP TABLE \`_deadlines_v\`;`)
  await db.run(sql`DROP TABLE \`authorities\`;`)
  await db.run(sql`DROP TABLE \`_authorities_v\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	\`media_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "media_id") SELECT "id", "order", "parent_id", "path", "users_id", "media_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_media_id_idx\` ON \`payload_locked_documents_rels\` (\`media_id\`);`)
}
