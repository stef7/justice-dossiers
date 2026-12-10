import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'
import { keepAllVersions } from './history'

/** Something owed by a date, set by one source and met by another. */
export const Deadlines: CollectionConfig = {
  slug: 'deadlines',
  access: signedInOnly(),
  admin: {
    defaultColumns: ['summary', 'matter', 'owedBy', 'dueOn', 'metBy'],
    useAsTitle: 'summary',
  },
  fields: [
    { name: 'summary', type: 'text', required: true },
    { name: 'matter', type: 'relationship', relationTo: 'matters', required: true },
    {
      name: 'owedBy',
      type: 'select',
      admin: { description: 'Who has to act: you, or the body.' },
      options: ['me', 'body'],
      required: true,
    },
    {
      name: 'setBy',
      type: 'relationship',
      admin: { description: 'The source that set this deadline.' },
      relationTo: 'sources',
      required: true,
    },
    { name: 'setOn', type: 'date', required: true },
    {
      name: 'dueOn',
      type: 'date',
      required: true,
      validate: (value, { siblingData }) => {
        if (!value) return 'A due date is required.'
        const setOn = (siblingData as { setOn?: Date | string }).setOn
        if (setOn && new Date(value) < new Date(setOn)) {
          return 'The due date cannot be before the date it was set.'
        }
        return true
      },
    },
    {
      name: 'metBy',
      type: 'relationship',
      admin: { description: 'The source that met it. Empty means it is still outstanding.' },
      relationTo: 'sources',
    },
  ],
  trash: true,
  versions: keepAllVersions,
}
