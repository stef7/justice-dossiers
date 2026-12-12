import type { Field, Validate } from 'payload'

import type { Source } from '../payload-types'
import type { CheckIn } from './checkIn'

const idOf = (value: unknown) =>
  value && typeof value === 'object' ? (value as { id: number | string }).id : value

/** A source can sit inside another, but never inside itself or one of its own parts. */
const noLoop: CheckIn<Source, Validate> = async (value, { id, req, siblingData }) => {
  if (value == null) return true
  let current = idOf(value)
  for (let step = 0; current != null; step++) {
    if (id != null && String(current) === String(id)) return 'A source cannot sit inside itself.'
    if (step > 50) return 'Too many levels of sources inside sources.'
    const parent = await req.payload
      .findByID({ collection: 'sources', depth: 0, id: current as number, req, trash: true })
      .catch(() => undefined)
    if (!parent) return 'No such source.'
    if (step === 0) {
      const caseId = idOf(siblingData.case)
      if (caseId != null && String(idOf(parent.case)) !== String(caseId)) {
        return 'That source is in another case.'
      }
    }
    current = idOf(parent.partOf)
  }
  return true
}

/** Where a source sits: an attachment in an email, or one document in a release. */
export const partOfFields: Field[] = [
  {
    name: 'partOf',
    type: 'relationship',
    admin: { description: 'The email, release or bundle this sits inside, if any.' },
    relationTo: 'sources',
    validate: noLoop,
  },
  {
    name: 'pages',
    type: 'text',
    admin: { description: 'Where it sits in that file, such as "12-14".' },
    maxLength: 30,
  },
  {
    name: 'contains',
    type: 'join',
    admin: { allowCreate: false, defaultColumns: ['title', 'pages', 'occurredAt'] },
    collection: 'sources',
    on: 'partOf',
  },
]
