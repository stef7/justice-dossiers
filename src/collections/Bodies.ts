import type { CollectionConfig } from 'payload';

import { signedInOnly } from '../access/signedIn';
import { keepAllVersions } from './history';
import { navGroups } from '../nav/groups';

/**
 * An organisation a matter is with: an agency, a regulator, a tribunal, a publisher, a charity.
 * Someone known only by role, such as a senator's office, is recorded as a body too.
 */
export const Bodies: CollectionConfig = {
  slug: 'bodies',
  access: signedInOnly({ shared: true }),
  defaultSort: 'name',
  admin: {
    group: navGroups.parties,
    listSearchableFields: ['name', 'shortName'],
    useAsTitle: 'name',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      admin: { description: 'Its full name, as it writes it. Unique.' },
      maxLength: 120,
      required: true,
      unique: true,
    },
    {
      name: 'kind',
      type: 'select',
      admin: { description: 'What sort of body it is.' },
      options: [
        'agency',
        'regulator',
        'tribunal',
        'publisher',
        'charity',
        { label: 'related entity', value: 'related-entity' },
        'other',
      ],
      required: true,
    },
    {
      name: 'shortName',
      type: 'text',
      admin: { description: 'What it is called for short, such as its initials.' },
      maxLength: 40,
    },
  ],
  trash: true,
  versions: keepAllVersions,
};
