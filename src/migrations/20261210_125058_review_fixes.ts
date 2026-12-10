import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`media_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`cases_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`cases_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`media_rels_order_idx\` ON \`media_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`media_rels_parent_idx\` ON \`media_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`media_rels_path_idx\` ON \`media_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`media_rels_cases_id_idx\` ON \`media_rels\` (\`cases_id\`);`)
  await db.run(sql`ALTER TABLE \`media\` ADD \`deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`media_deleted_at_idx\` ON \`media\` (\`deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`cases\` ADD \`deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`cases_deleted_at_idx\` ON \`cases\` (\`deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`_cases_v\` ADD \`version_deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`_cases_v_version_version_deleted_at_idx\` ON \`_cases_v\` (\`version_deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`bodies\` ADD \`deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`bodies_deleted_at_idx\` ON \`bodies\` (\`deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`_bodies_v\` ADD \`version_deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`_bodies_v_version_version_deleted_at_idx\` ON \`_bodies_v\` (\`version_deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`matters\` ADD \`deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`matters_deleted_at_idx\` ON \`matters\` (\`deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`_matters_v\` ADD \`version_deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_deleted_at_idx\` ON \`_matters_v\` (\`version_deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`sources\` ADD \`deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`sources_deleted_at_idx\` ON \`sources\` (\`deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`_sources_v\` ADD \`version_deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_deleted_at_idx\` ON \`_sources_v\` (\`version_deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`deadlines\` ADD \`deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`deadlines_deleted_at_idx\` ON \`deadlines\` (\`deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`_deadlines_v\` ADD \`version_deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_version_deleted_at_idx\` ON \`_deadlines_v\` (\`version_deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`authorities\` ADD \`deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`authorities_deleted_at_idx\` ON \`authorities\` (\`deleted_at\`);`)
  await db.run(sql`ALTER TABLE \`_authorities_v\` ADD \`version_deleted_at\` text;`)
  await db.run(sql`CREATE INDEX \`_authorities_v_version_version_deleted_at_idx\` ON \`_authorities_v\` (\`version_deleted_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`media_rels\`;`)
  await db.run(sql`DROP INDEX \`media_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`media\` DROP COLUMN \`deleted_at\`;`)
  await db.run(sql`DROP INDEX \`cases_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`cases\` DROP COLUMN \`deleted_at\`;`)
  await db.run(sql`DROP INDEX \`_cases_v_version_version_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` DROP COLUMN \`version_deleted_at\`;`)
  await db.run(sql`DROP INDEX \`bodies_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`bodies\` DROP COLUMN \`deleted_at\`;`)
  await db.run(sql`DROP INDEX \`_bodies_v_version_version_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`_bodies_v\` DROP COLUMN \`version_deleted_at\`;`)
  await db.run(sql`DROP INDEX \`matters_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`matters\` DROP COLUMN \`deleted_at\`;`)
  await db.run(sql`DROP INDEX \`_matters_v_version_version_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`_matters_v\` DROP COLUMN \`version_deleted_at\`;`)
  await db.run(sql`DROP INDEX \`sources_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`sources\` DROP COLUMN \`deleted_at\`;`)
  await db.run(sql`DROP INDEX \`_sources_v_version_version_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`_sources_v\` DROP COLUMN \`version_deleted_at\`;`)
  await db.run(sql`DROP INDEX \`deadlines_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`deadlines\` DROP COLUMN \`deleted_at\`;`)
  await db.run(sql`DROP INDEX \`_deadlines_v_version_version_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`_deadlines_v\` DROP COLUMN \`version_deleted_at\`;`)
  await db.run(sql`DROP INDEX \`authorities_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`authorities\` DROP COLUMN \`deleted_at\`;`)
  await db.run(sql`DROP INDEX \`_authorities_v_version_version_deleted_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`_authorities_v\` DROP COLUMN \`version_deleted_at\`;`)
}
