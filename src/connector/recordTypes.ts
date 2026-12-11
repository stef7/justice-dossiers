import type { CollectionSlug } from 'payload'

/** The record types an assistant can read and write through the connector. */
export const recordTypes = [
  'authorities',
  'bodies',
  'cases',
  'deadlines',
  'matters',
  'sources',
  'terms',
] as const satisfies readonly CollectionSlug[]
