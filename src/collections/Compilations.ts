import type { CollectionConfig } from 'payload';

import { signedInOnly } from '../access/signedIn';
import { navGroups } from '../nav/groups';
import { peekCell } from '../peek/cell';
import { dayFormat } from './dateDisplay';
import { keepAllVersions } from './history';

/**
 * One compilation of an Act or other authority: the text as it stood from a given date, with a
 * link to that text on the official register. Recorded once, then picked by any citation of it.
 */
export const Compilations: CollectionConfig = {
  slug: 'compilations',
  access: signedInOnly({ shared: true }),
  defaultSort: '-asAt',
  admin: {
    defaultColumns: ['label', 'authority', 'asAt'],
    group: navGroups.law,
    description:
      'Compilations (or authorised versions) of Acts and other authorities, each with its own link.',
    listSearchableFields: ['label'],
    useAsTitle: 'label',
  },
  fields: [
    {
      name: 'authority',
      type: 'relationship',
      admin: {
        components: peekCell,
        description: 'The Act, rules or other authority this is a compilation of.',
      },
      relationTo: 'authorities',
      required: true,
    },
    {
      name: 'label',
      type: 'text',
      admin: {
        description:
          'How the register names it, such as "Compilation No. 12", "Version 034" or "March 2026".',
      },
      maxLength: 60,
      required: true,
    },
    {
      name: 'asAt',
      type: 'date',
      admin: {
        date: { displayFormat: dayFormat, pickerAppearance: 'dayOnly' },
        description: 'The day this compilation is in force from.',
      },
      label: 'As at',
      required: true,
    },
    {
      name: 'url',
      type: 'text',
      admin: { description: 'This compilation on the official register.' },
      label: 'Link',
      maxLength: 2048,
      required: true,
    },
    {
      name: 'citedBySources',
      type: 'join',
      admin: { defaultColumns: ['title', 'matter', 'occurredAt'] },
      collection: 'sources',
      label: 'Cited by sources',
      on: 'citations.compilation',
    },
    {
      name: 'citedByMatters',
      type: 'join',
      admin: { defaultColumns: ['reference', 'title'] },
      collection: 'matters',
      label: 'Cited by matters',
      on: 'citations.compilation',
    },
  ],
  trash: true,
  versions: keepAllVersions,
};
