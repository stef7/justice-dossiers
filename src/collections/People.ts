import type { CollectionConfig } from 'payload';

import { audienceField } from '../access/audience';
import { signedInOnly } from '../access/signedIn';
import { keepAllVersions } from './history';
import { peekCell } from '../peek/cell';
import { navGroups } from '../nav/groups';

/**
 * A named person who sends, receives or is copied into sources. People belong to
 * cases rather than being shared like bodies, so a person in one case is never
 * shown in another, such as someone known there only by a pseudonym.
 */
export const People: CollectionConfig = {
  slug: 'people',
  access: signedInOnly({ audience: true }),
  defaultSort: 'name',
  admin: {
    group: navGroups.parties,
    defaultColumns: ['name', 'case', 'role', 'body'],
    listSearchableFields: ['name', 'aliases'],
    useAsTitle: 'name',
  },
  fields: [
    audienceField,
    {
      name: 'name',
      type: 'text',
      maxLength: 60,
      admin: {
        description:
          'As the person signs or is named in the documents. Someone known only by role is a body, not a person.',
      },
      required: true,
    },
    {
      name: 'aliases',
      type: 'text',
      maxLength: 60,
      admin: {
        description: 'Other spellings or forms of the name, such as a transcript misspelling.',
      },
      hasMany: true,
    },
    {
      name: 'role',
      type: 'text',
      admin: { description: 'Job title as shown in the documents.' },
      maxLength: 120,
    },
    {
      name: 'body',
      type: 'relationship',
      admin: { components: peekCell, description: 'The body they work for, if any.' },
      relationTo: 'bodies',
    },
  ],
  trash: true,
  versions: keepAllVersions,
};
