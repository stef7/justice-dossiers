import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'
import { keepAllVersions } from './history'

/** A case groups the matters, sources and deadlines that belong together. */
export const Cases: CollectionConfig = {
  slug: 'cases',
  access: signedInOnly({ shared: true }),
  admin: { useAsTitle: 'name' },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    { name: 'summary', type: 'textarea' },
  ],
  trash: true,
  versions: keepAllVersions,
}
