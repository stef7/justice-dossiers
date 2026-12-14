import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`matters\` ADD \`short_name\` text;`)
  await db.run(sql`CREATE UNIQUE INDEX \`matters_short_name_idx\` ON \`matters\` (\`short_name\`);`)
  await db.run(sql`ALTER TABLE \`_matters_v\` ADD \`version_short_name\` text;`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_version_short_name_idx\` ON \`_matters_v\` (\`version_short_name\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX \`matters_short_name_idx\`;`)
  await db.run(sql`ALTER TABLE \`matters\` DROP COLUMN \`short_name\`;`)
  await db.run(sql`DROP INDEX \`_matters_v_version_version_short_name_idx\`;`)
  await db.run(sql`ALTER TABLE \`_matters_v\` DROP COLUMN \`version_short_name\`;`)
}
