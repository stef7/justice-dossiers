import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'
import { citations } from './citations'
import { keepAllVersions } from './history'
import { hashFromFile } from './sourceHash'

/** One document or communication in a matter: an email, a letter, a decision, a call. */
export const Sources: CollectionConfig = {
  slug: 'sources',
  access: signedInOnly(),
  admin: {
    defaultColumns: ['title', 'matter', 'occurredAt', 'direction', 'channel'],
    useAsTitle: 'title',
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'matter', type: 'relationship', relationTo: 'matters', required: true },
    {
      name: 'occurredAt',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'When it was sent, received or made.',
      },
      required: true,
    },
    {
      name: 'direction',
      type: 'select',
      options: ['sent', 'received', 'internal'],
      required: true,
    },
    {
      name: 'channel',
      type: 'select',
      options: ['email', 'web-form', 'portal', 'phone', 'post', 'in-person', 'publication'],
      required: true,
    },
    {
      name: 'counterpart',
      type: 'relationship',
      admin: { description: 'Who it was sent to or received from, if not the body of the matter.' },
      relationTo: 'bodies',
    },
    { name: 'file', type: 'upload', relationTo: 'media' },
    {
      name: 'sha256',
      type: 'text',
      admin: {
        description:
          'SHA-256 of the original, as 64 lowercase hex characters. Filled in from the stored file, if there is one.',
      },
      unique: true,
      validate: (value: null | string | undefined) =>
        !value || /^[0-9a-f]{64}$/.test(value) || 'Must be 64 lowercase hex characters.',
    },
    {
      name: 'text',
      type: 'textarea',
      admin: { description: 'The full text, exactly as written.' },
    },
    { name: 'url', type: 'text' },
    citations,
  ],
  hooks: { beforeValidate: [hashFromFile] },
  trash: true,
  versions: keepAllVersions,
}
