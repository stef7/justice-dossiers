import type { CollectionSlug } from 'payload';

/** The record types an assistant can read and write through the connector. */
export const recordTypes = [
  'authorities',
  'bodies',
  'cases',
  'compilations',
  'deadlines',
  'matters',
  'people',
  'provisions',
  'sources',
  'terms',
] as const satisfies readonly CollectionSlug[];
