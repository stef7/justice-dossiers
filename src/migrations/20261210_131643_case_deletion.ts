import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`cases\` ADD \`when_deleted\` text DEFAULT 'trash-own';`)
  await db.run(sql`ALTER TABLE \`_cases_v\` ADD \`version_when_deleted\` text DEFAULT 'trash-own';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`cases\` DROP COLUMN \`when_deleted\`;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` DROP COLUMN \`version_when_deleted\`;`)
}
