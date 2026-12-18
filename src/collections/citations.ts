import type { ArrayField, RelationshipFieldSingleValidation, Where } from 'payload';

import type { Source } from '../payload-types';
import type { CheckIn } from './checkIn';

import { relationId } from '../db/relationId';

/** One row of a record's citations. */
type Citation = NonNullable<Source['citations']>[number];

/** Offers only records that belong to the authority this row cites. */
const ofCitedAuthority = ({ siblingData }: { siblingData: unknown }) => {
  const authority = relationId(
    typeof siblingData === 'object' && siblingData !== null && 'authority' in siblingData
      ? siblingData.authority
      : undefined,
  );
  return authority === undefined ? true : ({ authority: { equals: authority } } satisfies Where);
};

/** Refuses a section or compilation that belongs to a different authority from the one cited. */
const partOfCitedAuthority = (collection: 'compilations' | 'provisions', message: string) =>
  (async (value, { req, siblingData }) => {
    const id = relationId(value);
    if (id === undefined) return true;
    const found = await req.payload
      .findByID({ collection, depth: 0, id, req })
      .catch(() => undefined);
    if (!found) return `No such ${collection === 'provisions' ? 'provision' : 'compilation'}.`;
    return relationId(found.authority) === relationId(siblingData.authority) || message;
  }) satisfies CheckIn<Citation, RelationshipFieldSingleValidation>;

/**
 * The laws, decisions and guidelines a record cites, each with an optional pinpoint, the
 * recorded provision it points at, and the compilation relied on, if there is one.
 */
export const citations: ArrayField = {
  name: 'citations',
  type: 'array',
  admin: {
    description: 'Each authority this cites, with the paragraph or section if it names one.',
    initCollapsed: false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'authority',
          type: 'relationship',
          admin: { width: '70%' },
          relationTo: 'authorities',
          required: true,
        },
        {
          name: 'pinpoint',
          type: 'text',
          maxLength: 40,
          admin: {
            description: 'Such as "para 17" or "s 11A(5)".',
            width: '30%',
          },
        },
      ],
    },
    {
      name: 'provision',
      type: 'relationship',
      admin: { description: 'The recorded section the pinpoint names, if it is recorded.' },
      // Only the cited authority's own sections are offered.
      filterOptions: ofCitedAuthority,
      relationTo: 'provisions',
      validate: partOfCitedAuthority('provisions', 'Must be a section of the cited authority.'),
    },
    {
      name: 'compilation',
      type: 'relationship',
      admin: {
        description: 'The compilation (or version) relied on, if it matters which one.',
      },
      // Only the cited authority's own compilations are offered.
      filterOptions: ofCitedAuthority,
      relationTo: 'compilations',
      validate: partOfCitedAuthority(
        'compilations',
        'Must be a compilation of the cited authority.',
      ),
    },
  ],
};
