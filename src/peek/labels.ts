import { matterName } from '../views/records'
import type { PeekRef, PeekType } from './shape'

/**
 * How a record is named when another record refers to it, and the references a peek holds.
 */

/** The fields that name a record of each type, which is all a reference to it needs. */
export const labelFields = {
  authorities: { citation: true },
  bodies: { name: true },
  cases: { name: true },
  deadlines: { summary: true },
  matters: { reference: true, shortName: true, title: true },
  people: { name: true },
  provisions: { section: true },
  sources: { title: true },
  terms: { name: true },
} as const satisfies Record<PeekType, Record<string, true>>

/** Any record, as Payload returns it: an object with an id. */
type Named = object & { id: number }

/** A text field of a record, if it has one. */
const textOf = (
  doc: object,
  field: 'citation' | 'name' | 'reference' | 'section' | 'shortName' | 'summary' | 'title',
) => {
  const value: unknown = Object.getOwnPropertyDescriptor(doc, field)?.value
  return typeof value === 'string' ? value : undefined
}

/** "17" as "s 17"; a part that is not numbered, such as "Sch 2", as it is. */
const sectionLabel = (section: string) => (/^\d/u.test(section) ? `s ${section}` : section)

/** What to call a record when another record refers to it. */
const labelOf = (type: PeekType, doc: Named): string => {
  switch (type) {
    case 'authorities': {
      return textOf(doc, 'citation') ?? ''
    }
    case 'deadlines': {
      return textOf(doc, 'summary') ?? ''
    }
    case 'provisions': {
      return sectionLabel(textOf(doc, 'section') ?? '')
    }
    case 'matters': {
      return matterName({
        reference: textOf(doc, 'reference') ?? null,
        shortName: textOf(doc, 'shortName') ?? null,
        title: textOf(doc, 'title') ?? '',
      })
    }
    case 'sources': {
      return textOf(doc, 'title') ?? ''
    }
    case 'bodies':
    case 'cases':
    case 'people':
    case 'terms': {
      return textOf(doc, 'name') ?? ''
    }
  }
}

/** A related record that was fetched, rather than left as a bare id. */
const isNamed = (value: unknown): value is Named =>
  typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'number'

/**
 * A reference to a related record, or nothing if it was not filled in. A related record the
 * viewer may not read comes back as a bare id, and is left out: a peek never hints at it.
 */
export const refOf = (type: PeekType, value: unknown): PeekRef | undefined =>
  isNamed(value) ? { id: value.id, label: labelOf(type, value), type } : undefined

/** References to a list of related records of one type. */
export const refsOf = (type: PeekType, values: unknown): PeekRef[] =>
  (Array.isArray(values) ? values : [values])
    .map((value) => refOf(type, value))
    .filter((ref): ref is PeekRef => Boolean(ref))

/** A person or a body, as stored by a field that can point at either. */
type Party = { relationTo: 'bodies' | 'people'; value: unknown } | null | undefined

export const partyRefs = (values: Party | Party[]): PeekRef[] =>
  (Array.isArray(values) ? values : [values])
    .map((party) => (party ? refOf(party.relationTo, party.value) : undefined))
    .filter((ref): ref is PeekRef => Boolean(ref))

/** The record's own reference, the heading of its peek. */
export const selfRef = (type: PeekType, doc: Named): PeekRef => ({
  id: doc.id,
  label: labelOf(type, doc),
  type,
})
