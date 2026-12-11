import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`users_cases\` ADD \`core\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`media\` ADD \`audience\` text DEFAULT 'everyone';`)
  await db.run(sql`ALTER TABLE \`matters\` ADD \`audience\` text DEFAULT 'everyone';`)
  await db.run(sql`ALTER TABLE \`_matters_v\` ADD \`version_audience\` text DEFAULT 'everyone';`)
  await db.run(sql`ALTER TABLE \`people\` ADD \`audience\` text DEFAULT 'everyone';`)
  await db.run(sql`ALTER TABLE \`_people_v\` ADD \`version_audience\` text DEFAULT 'everyone';`)
  await db.run(sql`ALTER TABLE \`sources\` ADD \`audience\` text DEFAULT 'everyone';`)
  await db.run(sql`ALTER TABLE \`_sources_v\` ADD \`version_audience\` text DEFAULT 'everyone';`)
  await db.run(sql`ALTER TABLE \`deadlines\` ADD \`audience\` text DEFAULT 'everyone';`)
  await db.run(sql`ALTER TABLE \`_deadlines_v\` ADD \`version_audience\` text DEFAULT 'everyone';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`users_cases\` DROP COLUMN \`core\`;`)
  await db.run(sql`ALTER TABLE \`media\` DROP COLUMN \`audience\`;`)
  await db.run(sql`ALTER TABLE \`matters\` DROP COLUMN \`audience\`;`)
  await db.run(sql`ALTER TABLE \`_matters_v\` DROP COLUMN \`version_audience\`;`)
  await db.run(sql`ALTER TABLE \`people\` DROP COLUMN \`audience\`;`)
  await db.run(sql`ALTER TABLE \`_people_v\` DROP COLUMN \`version_audience\`;`)
  await db.run(sql`ALTER TABLE \`sources\` DROP COLUMN \`audience\`;`)
  await db.run(sql`ALTER TABLE \`_sources_v\` DROP COLUMN \`version_audience\`;`)
  await db.run(sql`ALTER TABLE \`deadlines\` DROP COLUMN \`audience\`;`)
  await db.run(sql`ALTER TABLE \`_deadlines_v\` DROP COLUMN \`version_audience\`;`)
}
