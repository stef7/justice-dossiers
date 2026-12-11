import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-d1-sqlite'

import { termSeeds } from '../collections/termSeeds'
import type { TermList } from '../collections/Terms'

const seeds = () =>
  Object.entries(termSeeds).flatMap(([list, names]) =>
    names.map((name) => ({ list: list as TermList, name })),
  )

/** Adds the starting terms, skipping any that already exist. */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const data of seeds()) {
    const found = await payload.find({
      collection: 'terms',
      limit: 1,
      req,
      trash: true,
      where: { and: [{ list: { equals: data.list } }, { name: { equals: data.name } }] },
    })
    if (found.totalDocs === 0) await payload.create({ collection: 'terms', data, req })
  }
}

/** Leaves the terms in place: records may already use them. */
export async function down(_args: MigrateDownArgs): Promise<void> {}
