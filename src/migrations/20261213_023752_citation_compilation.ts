import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`matters_citations\` ADD \`compilation_id\` integer REFERENCES compilations(id);`)
  await db.run(sql`CREATE INDEX \`matters_citations_compilation_idx\` ON \`matters_citations\` (\`compilation_id\`);`)
  await db.run(sql`ALTER TABLE \`_matters_v_version_citations\` ADD \`compilation_id\` integer REFERENCES compilations(id);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_compilation_idx\` ON \`_matters_v_version_citations\` (\`compilation_id\`);`)
  await db.run(sql`ALTER TABLE \`sources_citations\` ADD \`compilation_id\` integer REFERENCES compilations(id);`)
  await db.run(sql`CREATE INDEX \`sources_citations_compilation_idx\` ON \`sources_citations\` (\`compilation_id\`);`)
  await db.run(sql`ALTER TABLE \`_sources_v_version_citations\` ADD \`compilation_id\` integer REFERENCES compilations(id);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_compilation_idx\` ON \`_sources_v_version_citations\` (\`compilation_id\`);`)
  await db.run(sql`ALTER TABLE \`deadlines_citations\` ADD \`compilation_id\` integer REFERENCES compilations(id);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_compilation_idx\` ON \`deadlines_citations\` (\`compilation_id\`);`)
  await db.run(sql`ALTER TABLE \`_deadlines_v_version_citations\` ADD \`compilation_id\` integer REFERENCES compilations(id);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_compilation_idx\` ON \`_deadlines_v_version_citations\` (\`compilation_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_matters_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`provision_id\` integer,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provision_id\`) REFERENCES \`provisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`matters\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_matters_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id" FROM \`matters_citations\`;`)
  await db.run(sql`DROP TABLE \`matters_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new_matters_citations\` RENAME TO \`matters_citations\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`matters_citations_order_idx\` ON \`matters_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`matters_citations_parent_id_idx\` ON \`matters_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_citations_authority_idx\` ON \`matters_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE INDEX \`matters_citations_provision_idx\` ON \`matters_citations\` (\`provision_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__matters_v_version_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`provision_id\` integer,
  	\`_uuid\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provision_id\`) REFERENCES \`provisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_matters_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new__matters_v_version_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id", "_uuid") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id", "_uuid" FROM \`_matters_v_version_citations\`;`)
  await db.run(sql`DROP TABLE \`_matters_v_version_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new__matters_v_version_citations\` RENAME TO \`_matters_v_version_citations\`;`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_order_idx\` ON \`_matters_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_parent_id_idx\` ON \`_matters_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_authority_idx\` ON \`_matters_v_version_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE INDEX \`_matters_v_version_citations_provision_idx\` ON \`_matters_v_version_citations\` (\`provision_id\`);`)
  await db.run(sql`CREATE TABLE \`__new_sources_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`provision_id\` integer,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provision_id\`) REFERENCES \`provisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_sources_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id" FROM \`sources_citations\`;`)
  await db.run(sql`DROP TABLE \`sources_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new_sources_citations\` RENAME TO \`sources_citations\`;`)
  await db.run(sql`CREATE INDEX \`sources_citations_order_idx\` ON \`sources_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`sources_citations_parent_id_idx\` ON \`sources_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_citations_authority_idx\` ON \`sources_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_citations_provision_idx\` ON \`sources_citations\` (\`provision_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__sources_v_version_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`provision_id\` integer,
  	\`_uuid\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provision_id\`) REFERENCES \`provisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_sources_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new__sources_v_version_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id", "_uuid") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id", "_uuid" FROM \`_sources_v_version_citations\`;`)
  await db.run(sql`DROP TABLE \`_sources_v_version_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new__sources_v_version_citations\` RENAME TO \`_sources_v_version_citations\`;`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_order_idx\` ON \`_sources_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_parent_id_idx\` ON \`_sources_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_authority_idx\` ON \`_sources_v_version_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_citations_provision_idx\` ON \`_sources_v_version_citations\` (\`provision_id\`);`)
  await db.run(sql`CREATE TABLE \`__new_deadlines_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`provision_id\` integer,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provision_id\`) REFERENCES \`provisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`deadlines\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_deadlines_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id" FROM \`deadlines_citations\`;`)
  await db.run(sql`DROP TABLE \`deadlines_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new_deadlines_citations\` RENAME TO \`deadlines_citations\`;`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_order_idx\` ON \`deadlines_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_parent_id_idx\` ON \`deadlines_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_authority_idx\` ON \`deadlines_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE INDEX \`deadlines_citations_provision_idx\` ON \`deadlines_citations\` (\`provision_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__deadlines_v_version_citations\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`authority_id\` integer NOT NULL,
  	\`pinpoint\` text,
  	\`provision_id\` integer,
  	\`_uuid\` text,
  	FOREIGN KEY (\`authority_id\`) REFERENCES \`authorities\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`provision_id\`) REFERENCES \`provisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_deadlines_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new__deadlines_v_version_citations\`("_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id", "_uuid") SELECT "_order", "_parent_id", "id", "authority_id", "pinpoint", "provision_id", "_uuid" FROM \`_deadlines_v_version_citations\`;`)
  await db.run(sql`DROP TABLE \`_deadlines_v_version_citations\`;`)
  await db.run(sql`ALTER TABLE \`__new__deadlines_v_version_citations\` RENAME TO \`_deadlines_v_version_citations\`;`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_order_idx\` ON \`_deadlines_v_version_citations\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_parent_id_idx\` ON \`_deadlines_v_version_citations\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_authority_idx\` ON \`_deadlines_v_version_citations\` (\`authority_id\`);`)
  await db.run(sql`CREATE INDEX \`_deadlines_v_version_citations_provision_idx\` ON \`_deadlines_v_version_citations\` (\`provision_id\`);`)
}
