import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`provisions_subsections\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`pinpoint\` text NOT NULL,
  	\`reminder\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`provisions\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`provisions_subsections_order_idx\` ON \`provisions_subsections\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`provisions_subsections_parent_id_idx\` ON \`provisions_subsections\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`provisions\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`section\` text NOT NULL,
  	\`reminder\` text NOT NULL,
  	\`what\` text,
  	\`url\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`deleted_at\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`provisions_authority_idx\` ON \`provisions\` (\`authority_id\`);`)
  await db.run(sql`CREATE INDEX \`provisions_updated_at_idx\` ON \`provisions\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`provisions_created_at_idx\` ON \`provisions\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`provisions_deleted_at_idx\` ON \`provisions\` (\`deleted_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`authority_section_idx\` ON \`provisions\` (\`authority_id\`,\`section\`);`)
  await db.run(sql`CREATE TABLE \`_provisions_v_version_subsections\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`pinpoint\` text NOT NULL,
  	\`reminder\` text NOT NULL,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_provisions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_provisions_v_version_subsections_order_idx\` ON \`_provisions_v_version_subsections\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_provisions_v_version_subsections_parent_id_idx\` ON \`_provisions_v_version_subsections\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_provisions_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_authority_id\` integer NOT NULL,
  	\`version_section\` text NOT NULL,
  	\`version_reminder\` text NOT NULL,
  	\`version_what\` text,
  	\`version_url\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_deleted_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`provisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_provisions_v_parent_idx\` ON \`_provisions_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_provisions_v_version_version_authority_idx\` ON \`_provisions_v\` (\`version_authority_id\`);`)
  await db.run(sql`CREATE INDEX \`_provisions_v_version_version_updated_at_idx\` ON \`_provisions_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_provisions_v_version_version_created_at_idx\` ON \`_provisions_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_provisions_v_version_version_deleted_at_idx\` ON \`_provisions_v\` (\`version_deleted_at\`);`)
  await db.run(sql`CREATE INDEX \`_provisions_v_created_at_idx\` ON \`_provisions_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_provisions_v_updated_at_idx\` ON \`_provisions_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`version_authority_version_section_idx\` ON \`_provisions_v\` (\`version_authority_id\`,\`version_section\`);`)
  await db.run(sql`ALTER TABLE \`matters_citations\` ADD \`provision_id\` integer REFERENCES provisions(id);`)
  await db.run(sql`CREATE INDEX \`matters_citations_provision_idx\` ON \`matters_citations\` (\`provision_id\`);`)
  await db.run(sql`ALTER TABLE \`_matters_v_version_citations\` ADD \`provision_id\` integer REFERENCES provisions(id);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_provision_idx\` ON \`_matters_v_version_citations\` (\`provision_id\`);`)
  await db.run(sql`ALTER TABLE \`sources_citations\` ADD \`provision_id\` integer REFERENCES provisions(id);`)
  await db.run(sql`CREATE INDEX \`sources_citations_provision_idx\` ON \`sources_citations\` (\`provision_id\`);`)
  await db.run(sql`ALTER TABLE \`_sources_v_version_citations\` ADD \`provision_id\` integer REFERENCES provisions(id);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_provision_idx\` ON \`_sources_v_version_citations\` (\`provision_id\`);`)
  await db.run(sql`ALTER TABLE \`deadlines_citations\` ADD \`provision_id\` integer REFERENCES provisions(id);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_provision_idx\` ON \`deadlines_citations\` (\`provision_id\`);`)
  await db.run(sql`ALTER TABLE \`_deadlines_v_version_citations\` ADD \`provision_id\` integer REFERENCES provisions(id);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_provision_idx\` ON \`_deadlines_v_version_citations\` (\`provision_id\`);`)
  await db.run(sql`ALTER TABLE \`authorities\` ADD \`short_name\` text;`)
  await db.run(sql`ALTER TABLE \`_authorities_v\` ADD \`version_short_name\` text;`)
  await db.run(sql`ALTER TABLE \`payload_mcp_api_keys\` ADD \`provisions_find\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`payload_mcp_api_keys\` ADD \`provisions_create\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`payload_mcp_api_keys\` ADD \`provisions_update\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`provisions_id\` integer REFERENCES provisions(id);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_provisions_id_idx\` ON \`payload_locked_documents_rels\` (\`provisions_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`provisions_subsections\`;`)
  await db.run(sql`DROP TABLE \`provisions\`;`)
  await db.run(sql`DROP TABLE \`_provisions_v_version_subsections\`;`)
  await db.run(sql`DROP TABLE \`_provisions_v\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_matters_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_matters_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint" FROM \`matters_citations\`;`)
  await db.run(sql`DROP TABLE \`matters_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new_matters_citations\` RENAME TO \`matters_citations\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`matters_citations_order_idx\` ON \`matters_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`matters_citations_parent_id_idx\` ON \`matters_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_citations_authority_idx\` ON \`matters_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__matters_v_version_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_matters_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new__matters_v_version_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "_uuid") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "_uuid" FROM \`_matters_v_version_citations\`;`)
  await db.run(sql`DROP TABLE \`_matters_v_version_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new__matters_v_version_citations\` RENAME TO \`_matters_v_version_citations\`;`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_order_idx\` ON \`_matters_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_parent_id_idx\` ON \`_matters_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_authority_idx\` ON \`_matters_v_version_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`__new_sources_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_sources_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint" FROM \`sources_citations\`;`)
  await db.run(sql`DROP TABLE \`sources_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new_sources_citations\` RENAME TO \`sources_citations\`;`)
  await db.run(sql`CREATE INDEX \`sources_citations_order_idx\` ON \`sources_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`sources_citations_parent_id_idx\` ON \`sources_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_citations_authority_idx\` ON \`sources_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__sources_v_version_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_sources_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new__sources_v_version_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "_uuid") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "_uuid" FROM \`_sources_v_version_citations\`;`)
  await db.run(sql`DROP TABLE \`_sources_v_version_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new__sources_v_version_citations\` RENAME TO \`_sources_v_version_citations\`;`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_order_idx\` ON \`_sources_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_parent_id_idx\` ON \`_sources_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_authority_idx\` ON \`_sources_v_version_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`__new_deadlines_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_deadlines_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint" FROM \`deadlines_citations\`;`)
  await db.run(sql`DROP TABLE \`deadlines_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new_deadlines_citations\` RENAME TO \`deadlines_citations\`;`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_order_idx\` ON \`deadlines_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_parent_id_idx\` ON \`deadlines_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_authority_idx\` ON \`deadlines_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__deadlines_v_version_citations\` (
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
  await db.run(sql`INSERT INTO \`__new__deadlines_v_version_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "_uuid") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "_uuid" FROM \`_deadlines_v_version_citations\`;`)
  await db.run(sql`DROP TABLE \`_deadlines_v_version_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new__deadlines_v_version_citations\` RENAME TO \`_deadlines_v_version_citations\`;`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_order_idx\` ON \`_deadlines_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_parent_id_idx\` ON \`_deadlines_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_authority_idx\` ON \`_deadlines_v_version_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	\`media_id\` integer,
  	\`cases_id\` integer,
  	\`bodies_id\` integer,
  	\`matters_id\` integer,
  	\`people_id\` integer,
  	\`sources_id\` integer,
  	\`deadlines_id\` integer,
  	\`authorities_id\` integer,
  	\`terms_id\` integer,
  	\`payload_mcp_api_keys_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`cases_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`bodies_id\`) REFERENCES \`bodies\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`matters_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`deadlines_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`authorities_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`terms_id\`) REFERENCES \`terms\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`payload_mcp_api_keys_id\`) REFERENCES \`payload_mcp_api_keys\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "media_id", "cases_id", "bodies_id", "matters_id", "people_id", "sources_id", "deadlines_id", "authorities_id", "terms_id", "payload_mcp_api_keys_id") SELECT "id", "order", "parent_id", "path", "users_id", "media_id", "cases_id", "bodies_id", "matters_id", "people_id", "sources_id", "deadlines_id", "authorities_id", "terms_id", "payload_mcp_api_keys_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_media_id_idx\` ON \`payload_locked_documents_rels\` (\`media_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_cases_id_idx\` ON \`payload_locked_documents_rels\` (\`cases_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_bodies_id_idx\` ON \`payload_locked_documents_rels\` (\`bodies_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_matters_id_idx\` ON \`payload_locked_documents_rels\` (\`matters_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_people_id_idx\` ON \`payload_locked_documents_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_sources_id_idx\` ON \`payload_locked_documents_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_deadlines_id_idx\` ON \`payload_locked_documents_rels\` (\`deadlines_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_authorities_id_idx\` ON \`payload_locked_documents_rels\` (\`authorities_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_terms_id_idx\` ON \`payload_locked_documents_rels\` (\`terms_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_payload_mcp_api_keys_id_idx\` ON \`payload_locked_documents_rels\` (\`payload_mcp_api_keys_id\`);`)
  await db.run(sql`ALTER TABLE \`authorities\` DROP COLUMN \`short_name\`;`)
  await db.run(sql`ALTER TABLE \`_authorities_v\` DROP COLUMN \`version_short_name\`;`)
  await db.run(sql`ALTER TABLE \`payload_mcp_api_keys\` DROP COLUMN \`provisions_find\`;`)
  await db.run(sql`ALTER TABLE \`payload_mcp_api_keys\` DROP COLUMN \`provisions_create\`;`)
  await db.run(sql`ALTER TABLE \`payload_mcp_api_keys\` DROP COLUMN \`provisions_update\`;`)
}
