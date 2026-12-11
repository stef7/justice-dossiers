import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`matters_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`matters_citations_order_idx\` ON \`matters_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`matters_citations_parent_id_idx\` ON \`matters_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_citations_authority_idx\` ON \`matters_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`_matters_v_version_citations\` (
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
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_order_idx\` ON \`_matters_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_parent_id_idx\` ON \`_matters_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_authority_idx\` ON \`_matters_v_version_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`sources_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`sources_citations_order_idx\` ON \`sources_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`sources_citations_parent_id_idx\` ON \`sources_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_citations_authority_idx\` ON \`sources_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE TABLE \`_sources_v_version_citations\` (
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
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_order_idx\` ON \`_sources_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_parent_id_idx\` ON \`_sources_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_authority_idx\` ON \`_sources_v_version_citations\` (\`authority_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`matters_citations\`;`)
  await db.run(sql`DROP TABLE \`_matters_v_version_citations\`;`)
  await db.run(sql`DROP TABLE \`sources_citations\`;`)
  await db.run(sql`DROP TABLE \`_sources_v_version_citations\`;`)
}
