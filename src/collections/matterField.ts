import type { RelationshipField, Validate } from 'payload'
import { peekCell } from '../peek/cell'

import type { Deadline, Source } from '../payload-types'
import type { CheckIn } from './checkIn'

const idOf = (value: unknown) =>
  value && typeof value === 'object' ? (value as { id: number | string }).id : value

/** Every matter a record belongs to must be in the record's own case. */
const inSameCase: CheckIn<Deadline | Source, Validate> = async (value, { req, siblingData }) => {
  const ids = (Array.isArray(value) ? value : value ? [value] : []).map(idOf)
  if (ids.length === 0) return 'At least one matter is required.'
  const caseId = idOf(siblingData.case)
  for (const id of ids) {
    const matter = await req.payload
      .findByID({ collection: 'matters', depth: 0, id: id as number, req })
      .catch(() => undefined)
    if (!matter) return 'No such matter.'
    if (caseId != null && String(idOf(matter.case)) !== String(caseId)) {
      return `${matter.reference || matter.title} is in another case.`
    }
  }
  return true
}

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
}
