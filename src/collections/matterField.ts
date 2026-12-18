import type { RelationshipField, Validate } from 'payload';
import { peekCell } from '../peek/cell';

import type { Deadline, Source } from '../payload-types';
import { isBlank } from './checkIn';
import type { CheckIn } from './checkIn';
import { relationId } from '../db/relationId';

/** Every matter a record belongs to must be in the record's own case. */
const inSameCase: CheckIn<Deadline | Source, Validate> = async (value, { req, siblingData }) => {
  const ids = (Array.isArray(value) ? value : isBlank(value) ? [] : [value]).map((item) =>
    relationId(item),
  );
  if (ids.length === 0) return 'At least one matter is required.';
  const caseId = relationId(siblingData.case);
  for (const id of ids) {
    if (id === undefined) return 'No such matter.';
    const matter = await req.payload
      .findByID({ collection: 'matters', depth: 0, id, req })
      .catch(() => undefined);
    if (!matter) return 'No such matter.';
    if (caseId != null && String(relationId(matter.case)) !== String(caseId)) {
      return `${matter.reference || matter.title} is in another case.`;
    }
  }
  return true;
};

/**
 * The matters a source or deadline belongs to. Usually one; more when it serves
 * several matters equally, such as one letter answering two requests.
 */
export const matterField: RelationshipField = {
  name: 'matter',
  type: 'relationship',
  admin: {
    components: peekCell,
    description: 'Usually one. Add more only when it belongs to each equally.',
  },
  hasMany: true,
  relationTo: 'matters',
  required: true,
  validate: inSameCase,
};
