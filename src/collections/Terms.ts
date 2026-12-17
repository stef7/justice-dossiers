import type {
  CollectionConfig,
  RelationshipField,
  TextFieldSingleValidation,
  Where,
} from 'payload';

import { text } from 'payload/shared';

import type { Term } from '../payload-types';
import type { CheckIn } from './checkIn';

import { signedInOnly } from '../access/signedIn';
import { keepAllVersions } from './history';
import { relationId } from '../db/relationId';

/** The lists a term can belong to. Each list fills one kind of field. */
export const termLists = [
  'source-kind',
  'fidelity',
  'provenance-method',
  'date-basis',
  'matter-outcome',
] as const;

export type TermList = (typeof termLists)[number];

/**
 * One value in a short, growing list, such as a kind of source or how far a copy
 * can be trusted. Pick an existing term where one fits; add a new one only when none does.
 */
export const Terms: CollectionConfig = {
  slug: 'terms',
  access: signedInOnly({ shared: true }),
  defaultSort: 'name',
  admin: {
    // Listed under Admin at the top of the side menu (src/views/NavLinks), not among the records.
    group: false,
    defaultColumns: ['name', 'list', 'meaning'],
    listSearchableFields: ['name', 'meaning'],
    useAsTitle: 'name',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      admin: { description: 'The term itself, as detailed as known, such as "Signal message".' },
      maxLength: 60,
      required: true,
      // The database refuses a repeat too, but with an unreadable message.
      validate: (async (value, options) => {
        const { id, req, siblingData } = options;
        const list = siblingData.list;
        if (!value) return 'Required.';
        const basic = text(value, options);
        if (basic !== true) return basic;
        if (!list) return true;
        const found = await req.payload.find({
          collection: 'terms',
          depth: 0,
          limit: 1,
          req,
          trash: true,
          where: {
            and: [
              { list: { equals: list } },
              { name: { equals: value } },
              ...(id == null ? [] : [{ id: { not_equals: id } }]),
            ],
          },
        });
        return found.totalDocs === 0 || `"${value}" is already in this list, or in its trash.`;
      }) satisfies CheckIn<Term, TextFieldSingleValidation>,
    },
    {
      name: 'list',
      type: 'select',
      admin: { description: 'Which list it belongs to.' },
      options: [...termLists],
      required: true,
    },
    {
      name: 'meaning',
      type: 'text',
      admin: { description: 'One line on when to use this term.' },
      maxLength: 200,
    },
  ],
  indexes: [{ fields: ['list', 'name'], unique: true }],
  trash: true,
  versions: keepAllVersions,
};

/** A field that takes one term from one list, offering only that list's terms. */
export const termField = (name: string, list: TermList, description: string) =>
  ({
    name,
    type: 'relationship',
    admin: { description },
    filterOptions: () => ({ list: { equals: list } }) satisfies Where,
    hasMany: false,
    relationTo: 'terms',
    validate: async (value, { req }) => {
      if (value == null) return true;
      const id = relationId(value);
      if (id === undefined) return 'No such term.';
      const term = await req.payload
        .findByID({ collection: 'terms', id, depth: 0, req })
        .catch(() => undefined);
      if (!term) return 'No such term.';
      return term.list === list || `Must be a term from the ${list} list.`;
    },
  }) satisfies RelationshipField;
