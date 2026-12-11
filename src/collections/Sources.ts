import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'
import { citations } from './citations'
import { keepAllVersions } from './history'
import { hashFromFile } from './sourceHash'
import { termField } from './Terms'
import { partyField } from './parties'

/** One document or communication in a matter: an email, a letter, a decision, a call. */
export const Sources: CollectionConfig = {
  slug: 'sources',
  access: signedInOnly(),
  admin: {
    defaultColumns: ['title', 'matter', 'occurredAt', 'direction', 'from'],
    useAsTitle: 'title',
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    termField(
      'kind',
      'source-kind',
      'What it is: an email, a decision, a draft, a note made at the time.',
    ),
    {
      name: 'summary',
      type: 'text',
      admin: { description: 'One line on what it says or asks. 300 characters at most.' },
      maxLength: 300,
    },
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
      admin: {
        description:
          'Between others: passed between other people, such as a released email. Published: made public, such as an article.',
      },
      options: ['sent', 'received', 'internal', 'between-others', 'published'],
      required: true,
    },
    {
      name: 'channel',
      type: 'select',
      options: ['email', 'web-form', 'portal', 'phone', 'post', 'in-person', 'publication'],
      required: true,
    },
    partyField('from', 'Who sent or made it.'),
    partyField('onBehalfOf', 'Whom the sender acted for, such as "as authorised agent for".'),
    partyField('to', 'Who it was sent to.', true),
    partyField('cc', 'Who was copied in.', true),
    partyField('bcc', 'Who was blind copied.', true),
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
    termField(
      'fidelity',
      'fidelity',
      'How far the stored copy can be trusted to match the original.',
    ),
    termField('provenanceMethod', 'provenance-method', 'How this copy was obtained.'),
    {
      name: 'provenanceLink',
      type: 'text',
      admin: { description: 'Where the copy came from: a web address or chat link.' },
      validate: (value: null | string | undefined) =>
        !value || /^https?:\/\/\S+$/.test(value) || 'Must be a web address starting with http.',
    },
    citations,
  ],
  hooks: { beforeValidate: [hashFromFile] },
  trash: true,
  versions: keepAllVersions,
}
