import type { CollectionConfig } from 'payload';

import { signedInOnly } from '../access/signedIn';
import { keepAllVersions } from './history';
import { navGroups } from '../nav/groups';

/** A law, decision or guideline that can be cited. Recorded once, cited from anywhere. */
export const Authorities: CollectionConfig = {
  slug: 'authorities',
  access: signedInOnly({ shared: true }),
  defaultSort: 'citation',
  admin: {
    group: navGroups.law,
    defaultColumns: ['citation', 'kind', 'title'],
    listSearchableFields: ['citation', 'shortName', 'title'],
    useAsTitle: 'citation',
  },
  fields: [
    {
      name: 'citation',
      type: 'text',
      maxLength: 120,
      admin: { description: 'The citation exactly as it should appear when cited.' },
      required: true,
      unique: true,
    },
    {
      name: 'kind',
      type: 'select',
      admin: { description: 'What sort of authority it is.' },
      options: ['legislation', 'decision', 'guideline', 'other'],
      required: true,
    },
    {
      name: 'title',
      type: 'text',
      admin: { description: 'Its full title, if the citation does not give it.' },
      maxLength: 150,
    },
    {
      name: 'shortName',
      type: 'text',
      admin: { description: 'What it is called for short, such as "FOI Act".' },
      maxLength: 40,
    },
    {
      name: 'url',
      type: 'text',
      admin: { description: 'Where to read it, such as the official register.' },
      maxLength: 2048,
    },
    {
      name: 'note',
      type: 'textarea',
      admin: { description: 'Anything to remember when relying on it. 500 characters at most.' },
      maxLength: 500,
    },
    {
      name: 'provisions',
      type: 'join',
      admin: { defaultColumns: ['section', 'reminder'] },
      collection: 'provisions',
      label: 'Sections recorded',
      on: 'authority',
    },
    {
      name: 'compilations',
      type: 'join',
      admin: { defaultColumns: ['label', 'asAt'] },
      collection: 'compilations',
      defaultSort: '-asAt',
      label: 'Compilations recorded',
      on: 'authority',
    },
    {
      name: 'citedBySources',
      type: 'join',
      admin: { defaultColumns: ['title', 'matter', 'occurredAt'] },
      collection: 'sources',
      label: 'Cited by sources',
      on: 'citations.authority',
    },
    {
      name: 'citedByMatters',
      type: 'join',
      admin: { defaultColumns: ['reference', 'title'] },
      collection: 'matters',
      label: 'Cited by matters',
      on: 'citations.authority',
    },
  ],
  trash: true,
  versions: keepAllVersions,
};
