import type { CollectionSlug, Where } from 'payload'

import type { Viewer } from './records'

/** One kind of record that matched, with the first few matches and how many there are in all. */
export type FindGroup = {
  label: string
  matches: { id: number; title: string }[]
  slug: CollectionSlug
  total: number
}

/** Fewer letters than this would match almost everything. */
export const shortestSearch = 2
const perGroup = 8

/**
 * The record types a person can search: those with a list search box (Payload's own and its
 * plugins' tables have none set), in the order of the side menu.
 */
const searchable = ({ payload }: Viewer) =>
  payload.config.collections.filter(
    (collection) =>
      !collection.slug.startsWith('payload-') &&
      (collection.admin.listSearchableFields?.length ?? 0) > 0,
  )

/** The same query each list's own search box builds, so both find the same records. */
const matching = (fields: string[], text: string): Where => ({
  or: fields.map((field) => ({ [field]: { like: text } })),
})

/** The record's name as its own list shows it, or its number when it has none. */
const titleOf = (doc: { id: number }, field: string | undefined) => {
  const value: unknown = field ? Object.fromEntries(Object.entries(doc))[field] : undefined
  return typeof value === 'string' && value ? value : `#${doc.id}`
}

/**
 * Every record type's matches for some text, searched as the person looking, so nothing from a
 * case or core group they can't see turns up. Types with no match are left out.
 */
export const findEverywhere = async (viewer: Viewer, text: string): Promise<FindGroup[]> => {
  const wanted = text.trim()
  if (wanted.length < shortestSearch) return []
  const groups = await Promise.all(
    searchable(viewer).map(async ({ admin, labels, slug }) => {
      const found = await viewer.payload.find({
        collection: slug,
        depth: 0,
        limit: perGroup,
        overrideAccess: false,
        user: viewer.user,
        where: matching(admin.listSearchableFields ?? [], wanted),
      })
      return {
        label: typeof labels.plural === 'string' ? labels.plural : slug,
        matches: found.docs.map((doc: { id: number }) => ({
          id: doc.id,
          title: titleOf(doc, admin.useAsTitle),
        })),
        slug,
        total: found.totalDocs,
      }
    }),
  )
  return groups.filter((group) => group.total > 0)
}
