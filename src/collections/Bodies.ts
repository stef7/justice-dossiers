import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'
import { keepAllVersions } from './history'

/** An organisation a matter is with: an agency, a regulator, a tribunal, a publisher. */
export const Bodies: CollectionConfig = {
  slug: 'bodies',
  access: signedInOnly({ shared: true }),
  admin: { useAsTitle: 'name' },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    {
      name: 'kind',
      type: 'select',
      options: ['agency', 'regulator', 'tribunal', 'publisher', 'other'],
      required: true,
    },
    { name: 'shortName', type: 'text' },
  ],
  trash: true,
  versions: keepAllVersions,
}
