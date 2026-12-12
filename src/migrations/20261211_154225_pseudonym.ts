import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`cases_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`cases\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`cases_texts_order_parent\` ON \`cases_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_cases_v_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_cases_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_cases_v_texts_order_parent\` ON \`_cases_v_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`ALTER TABLE \`cases\` ADD \`pseudonymous\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`cases\` ADD \`pseudonym\` text;`)
  await db.run(sql`ALTER TABLE \`cases\` ADD \`protected_word_count\` numeric;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` ADD \`version_pseudonymous\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` ADD \`version_pseudonym\` text;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` ADD \`version_protected_word_count\` numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`cases_texts\`;`)
  await db.run(sql`DROP TABLE \`_cases_v_texts\`;`)
  await db.run(sql`ALTER TABLE \`cases\` DROP COLUMN \`pseudonymous\`;`)
  await db.run(sql`ALTER TABLE \`cases\` DROP COLUMN \`pseudonym\`;`)
  await db.run(sql`ALTER TABLE \`cases\` DROP COLUMN \`protected_word_count\`;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` DROP COLUMN \`version_pseudonymous\`;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` DROP COLUMN \`version_pseudonym\`;`)
  await db.run(sql`ALTER TABLE \`_cases_v\` DROP COLUMN \`version_protected_word_count\`;`)
}
