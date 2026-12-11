import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'
import { citations } from './citations'
import { keepAllVersions } from './history'

/** One proceeding with one body: a request, a review, a complaint, a submission. */
export const Matters: CollectionConfig = {
  slug: 'matters',
  access: signedInOnly(),
  admin: { defaultColumns: ['reference', 'title', 'kind', 'body'], useAsTitle: 'reference' },
  fields: [
    {
      name: 'reference',
      type: 'text',
      admin: { description: "The body's own reference for this matter, exactly as it writes it." },
      required: true,
      unique: true,
    },
    { name: 'title', type: 'text', required: true },
    {
      name: 'kind',
      type: 'select',
      options: ['request', 'review', 'complaint', 'submission', 'correspondence', 'other'],
      required: true,
    },
    { name: 'body', type: 'relationship', relationTo: 'bodies', required: true },
    {
      name: 'parent',
      type: 'relationship',
      admin: { description: 'The matter this one arises from, such as the request under review.' },
      relationTo: 'matters',
    },
    citations,
  ],
  trash: true,
  versions: keepAllVersions,
}
