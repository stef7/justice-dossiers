import type { CollectionConfig } from 'payload';

/** Keep every version of a record, forever. `0` means no limit. */
export const keepAllVersions = { maxPerDoc: 0 } satisfies CollectionConfig['versions'];
