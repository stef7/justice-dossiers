import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  // Hand-added: a filled-in pseudonym now marks the case, so drop any left behind an unticked box.
  await db.run(sql`UPDATE \`cases\` SET \`pseudonym\` = NULL WHERE NOT \`pseudonymous\`;`)
  await db.run(sql`ALTER TABLE \`cases\` DROP COLUMN \`pseudonymous\`;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` DROP COLUMN \`version_pseudonymous\`;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`cases\` ADD \`pseudonymous\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` ADD \`version_pseudonymous\` integer DEFAULT false;`)
  // Hand-added: tick the cases that have a pseudonym.
  await db.run(sql`UPDATE \`cases\` SET \`pseudonymous\` = true WHERE \`pseudonym\` IS NOT NULL;`)
}
