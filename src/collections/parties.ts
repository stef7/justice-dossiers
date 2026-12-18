import type { RelationshipField, Validate } from 'payload';
import { peekCell } from '../peek/cell';

import type { Deadline, Source } from '../payload-types';
import type { CheckIn } from './checkIn';
import { relationId } from '../db/relationId';

type Party = { relationTo: 'bodies' | 'people'; value: unknown };

const isParty = (item: unknown): item is Party =>
  typeof item === 'object' && item !== null && 'relationTo' in item && 'value' in item;

/**
 * A person must belong to the source's case, so a source never points at someone
 * from another case. Bodies are shared, so any body will do.
 */
const sameCase: CheckIn<Deadline | Source, Validate> = async (value, { req, siblingData }) => {
  const parties = (Array.isArray(value) ? value : [value]).filter((item) => isParty(item));
  const caseId = relationId(siblingData.case);
  for (const party of parties) {
    if (party.relationTo !== 'people') continue;
    const personId = relationId(party.value);
    if (personId === undefined) return 'No such person.';
    const person = await req.payload
      .findByID({ collection: 'people', depth: 0, id: personId, req })
      .catch(() => undefined);
    if (!person) return 'No such person.';
    const cases = (Array.isArray(person.case) ? person.case : [person.case]).map((item) =>
      relationId(item),
    );
    if (caseId == null || !cases.some((id) => String(id) === String(caseId))) {
      return `${person.name} doesn't belong to this case.`;
    }
  }
  return true;
};

/**
 * Who a source is from, to or copied to: a person in its case, or a body. Give `required` the
 * message to show when it is left empty.
 */
export const partyField = (
  name: string,
  description: string,
  { many = false, required }: { many?: boolean; required?: string } = {},
) => {
  // A custom check replaces Payload's own, so it has to refuse an empty value itself.
  const validate: typeof sameCase = async (value, args) =>
    required && (value == null || (Array.isArray(value) && value.length === 0))
      ? required
      : sameCase(value, args);
  return {
    name,
    type: 'relationship',
    admin: { components: peekCell, description },
    hasMany: many,
    relationTo: ['people', 'bodies'],
    required: Boolean(required),
    validate,
  } satisfies RelationshipField;
};
