import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'
import { keepAllVersions } from './history'

/** A law, decision or guideline that can be cited. Recorded once, cited from anywhere. */
export const Authorities: CollectionConfig = {
  slug: 'authorities',
  access: signedInOnly({ shared: true }),
  admin: { defaultColumns: ['citation', 'kind', 'title'], useAsTitle: 'citation' },
  fields: [
    {
      name: 'citation',
      type: 'text',
      admin: { description: 'The citation exactly as it should appear when cited.' },
      required: true,
      unique: true,
    },
    {
      name: 'kind',
      type: 'select',
      options: ['legislation', 'decision', 'guideline', 'other'],
      required: true,
    },
    { name: 'title', type: 'text' },
    { name: 'url', type: 'text' },
    { name: 'note', type: 'textarea' },
  ],
  trash: true,
  versions: keepAllVersions,
}
