import type { Payload } from 'payload'

import type {
  Authority,
  Body,
  Case,
  Deadline,
  Matter,
  Person,
  Source,
  Term,
} from '../payload-types'
import { deadlineStatus, matterLabel } from '../views/records'
import { formatDay, formatWhen, melbourneDay } from '../views/dates'
import type { Peek, PeekFact, PeekRef, PeekType } from './shape'

/** The fields that name a record of each type, which is all a reference to it needs. */
export const labelFields = {
  authorities: { citation: true },
  bodies: { name: true },
  cases: { name: true },
  deadlines: { summary: true },
  matters: { reference: true, title: true },
  people: { name: true },
  sources: { title: true },
  terms: { name: true },
} as const satisfies Record<PeekType, Record<string, true>>

type Named = Record<string, unknown> & { id: number }

/** What to call a record when another record refers to it. */
const labelOf = (type: PeekType, doc: Named): string => {
  switch (type) {
    case 'authorities':
      return String(doc.citation ?? '')
    case 'deadlines':
      return String(doc.summary ?? '')
    case 'matters': {
      const matter = doc as unknown as Pick<Matter, 'id' | 'reference' | 'title'>
      return `${matterLabel(matter)} · ${matter.title}`
    }
    case 'sources':
      return String(doc.title ?? '')
    default:
      return String(doc.name ?? '')
  }
}

/**
 * A reference to a related record, or nothing if it was not filled in. A related record the
 * viewer may not read comes back as a bare id, and is left out: a peek never hints at it.
 */
export const refOf = (type: PeekType, value: unknown): PeekRef | undefined =>
  value && typeof value === 'object' && 'id' in value
    ? { id: (value as Named).id, label: labelOf(type, value as Named), type }
    : undefined

/** References to a list of related records of one type. */
const refsOf = (type: PeekType, values: unknown): PeekRef[] =>
  (Array.isArray(values) ? values : [values])
    .map((value) => refOf(type, value))
    .filter((ref): ref is PeekRef => Boolean(ref))

/** A person or a body, as stored by a field that can point at either. */
type Party = { relationTo: 'bodies' | 'people'; value: unknown } | null | undefined

const partyRefs = (values: Party | Party[]): PeekRef[] =>
  (Array.isArray(values) ? values : [values])
    .map((party) => (party ? refOf(party.relationTo, party.value) : undefined))
    .filter((ref): ref is PeekRef => Boolean(ref))

/** Facts with nothing in them are left out. */
const facts = (...all: (PeekFact | false | null | undefined | '')[]): PeekFact[] =>
  all.filter(
    (fact): fact is PeekFact =>
      Boolean(fact) &&
      ('refs' in (fact as PeekFact)
        ? (fact as { refs: PeekRef[] }).refs.length > 0
        : Boolean((fact as { text: string }).text)),
  )

const text = (label: string, value: unknown): PeekFact | undefined =>
  value ? { label, text: String(value) } : undefined
const refs = (label: string, list: PeekRef[]): PeekFact => ({ label, refs: list })

/** The words a select field shows for a stored value, taken from the field itself. */
const optionLabel = (payload: Payload, type: PeekType, field: string, value: unknown) => {
  if (value == null) return undefined
  const config = payload.collections[type]?.config.flattenedFields.find((f) => f.name === field)
  const options = config && 'options' in config ? config.options : []
  const option = options.find((o) => (typeof o === 'string' ? o : o.value) === value)
  const label =
    option && typeof option === 'object' && typeof option.label === 'string' ? option.label : ''
  // A field listed as bare values shows them as stored, so they are made readable here.
  return label && label !== value ? label : readable(String(value))
}

/** "waiting-on-them" as "Waiting on them". */
const readable = (value: string) => {
  const words = value.replaceAll('-', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** A short passage: the first 300 characters, cut at a word. */
const excerptOf = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value.trim()) return undefined
  const trimmed = value.trim()
  if (trimmed.length <= 300) return trimmed
  return `${trimmed.slice(0, 300).replace(/\s+\S*$/, '')}…`
}

type Builder<T> = (doc: T, payload: Payload) => Omit<Peek, 'ref'>

/**
 * For each record type: the fields a peek reads, and how they are shown. A field that is not
 * listed here is never sent, so adding a field to a record type never adds it to its peek.
 */
export const peekRecords: {
  [K in PeekType]: { select: Record<string, true>; build: Builder<never> }
} = {
  authorities: {
    select: { citation: true, kind: true, note: true, title: true, url: true },
    build: ((doc: Authority, payload) => ({
      kind: 'Authority',
      gist: doc.title ?? undefined,
      facts: facts(
        text('Kind', optionLabel(payload, 'authorities', 'kind', doc.kind)),
        text('Link', doc.url),
      ),
      excerpt: excerptOf(doc.note),
    })) as Builder<never>,
  },
  bodies: {
    select: { kind: true, name: true, shortName: true },
    build: ((doc: Body, payload) => ({
      kind: 'Body',
      gist: doc.shortName ?? undefined,
      facts: facts(text('Kind', optionLabel(payload, 'bodies', 'kind', doc.kind))),
    })) as Builder<never>,
  },
  cases: {
    select: { name: true, pseudonym: true, pseudonymous: true, summary: true },
    build: ((doc: Case) => ({
      kind: 'Case',
      facts: facts(doc.pseudonymous && text('Runs under the pseudonym', doc.pseudonym)),
      excerpt: excerptOf(doc.summary),
    })) as Builder<never>,
  },
  deadlines: {
    select: { dueOn: true, matter: true, metBy: true, owedBy: true, setBy: true, summary: true },
    build: ((doc: Deadline) => {
      const status = deadlineStatus(doc, melbourneDay(new Date()))
      return {
        kind: 'Deadline',
        facts: facts(
          text('Due', `${formatDay(melbourneDay(doc.dueOn))} (${status})`),
          refs('Owed by', partyRefs(doc.owedBy as Party)),
          refs('Matters', refsOf('matters', doc.matter)),
          refs('Set by', refsOf('sources', doc.setBy)),
          refs('Met by', refsOf('sources', doc.metBy)),
        ),
      }
    }) as Builder<never>,
  },
  matters: {
    select: {
      body: true,
      kind: true,
      outcome: true,
      outcomeOn: true,
      parent: true,
      reference: true,
      status: true,
      title: true,
    },
    build: ((doc: Matter, payload) => ({
      kind: 'Matter',
      gist: doc.title,
      facts: facts(
        text('Kind', optionLabel(payload, 'matters', 'kind', doc.kind)),
        text('Status', optionLabel(payload, 'matters', 'status', doc.status)),
        refs('Body', refsOf('bodies', doc.body)),
        refs('Part of', refsOf('matters', doc.parent)),
        refs('Outcome', refsOf('terms', doc.outcome)),
        doc.outcomeOn && text('Outcome on', formatDay(melbourneDay(doc.outcomeOn))),
      ),
    })) as Builder<never>,
  },
  people: {
    select: { aliases: true, body: true, name: true, role: true },
    build: ((doc: Person) => ({
      kind: 'Person',
      gist: doc.role ?? undefined,
      facts: facts(
        text('Also known as', (doc.aliases ?? []).join(', ')),
        refs('With', refsOf('bodies', doc.body)),
      ),
    })) as Builder<never>,
  },
  sources: {
    select: {
      channel: true,
      datePrecision: true,
      direction: true,
      from: true,
      kind: true,
      matter: true,
      occurredAt: true,
      occurredBy: true,
      partOf: true,
      summary: true,
      title: true,
      to: true,
    },
    build: ((doc: Source, payload) => ({
      kind: 'Source',
      facts: facts(
        text(
          'When',
          formatWhen({ at: doc.occurredAt, by: doc.occurredBy, precision: doc.datePrecision }),
        ),
        refs('Kind', refsOf('terms', doc.kind)),
        text('Direction', optionLabel(payload, 'sources', 'direction', doc.direction)),
        text('Channel', optionLabel(payload, 'sources', 'channel', doc.channel)),
        refs('From', partyRefs(doc.from as Party)),
        refs('To', partyRefs((doc.to ?? []) as Party[])),
        refs('Matters', refsOf('matters', doc.matter)),
        refs('Part of', refsOf('sources', doc.partOf)),
      ),
      excerpt: excerptOf(doc.summary),
    })) as Builder<never>,
  },
  terms: {
    select: { list: true, meaning: true, name: true },
    build: ((doc: Term, payload) => ({
      kind: 'Term',
      gist: optionLabel(payload, 'terms', 'list', doc.list),
      facts: [],
      excerpt: excerptOf(doc.meaning),
    })) as Builder<never>,
  },
}

/** The record's own reference, the heading of its peek. */
export const selfRef = (type: PeekType, doc: Named): PeekRef => ({
  id: doc.id,
  label: labelOf(type, doc),
  type,
})
