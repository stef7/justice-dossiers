import type { RelationshipField, Validate } from 'payload'
import { peekCell } from '../peek/cell'

import type { Deadline, Source } from '../payload-types'
import type { CheckIn } from './checkIn'

type Party = { relationTo: 'bodies' | 'people'; value: number | string | { id: number | string } }

const idOf = (value: Party['value']) => (typeof value === 'object' ? value.id : value)
const caseIdOf = (value: unknown) =>
  value && typeof value === 'object' ? (value as { id: number | string }).id : value

/**
 * A person must belong to the source's case, so a source never points at someone
 * from another case. Bodies are shared, so any body will do.
 */
const sameCase: CheckIn<Deadline | Source, Validate> = async (value, { req, siblingData }) => {
  const parties = (Array.isArray(value) ? value : value ? [value] : []) as Party[]
  const caseId = caseIdOf(siblingData.case)
  for (const party of parties) {
    if (party.relationTo !== 'people') continue
    const person = await req.payload
      .findByID({ collection: 'people', depth: 0, id: idOf(party.value), req })
      .catch(() => undefined)
    if (!person) return 'No such person.'
    const cases = (Array.isArray(person.case) ? person.case : [person.case]).map(caseIdOf)
    if (caseId == null || !cases.some((id) => String(id) === String(caseId))) {
      return `${person.name} doesn't belong to this case.`
    }
  }
  return true
}

/** Who a source is from, to or copied to: a person in its case, or a body. */
export const partyField = (name: string, description: string, many = false): RelationshipField =>
  ({
    name,
    type: 'relationship',
    admin: { components: peekCell, description },
    hasMany: many,
    relationTo: ['people', 'bodies'],
    validate: sameCase,
  }) as RelationshipField
