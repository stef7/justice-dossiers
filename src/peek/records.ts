import type {
  Payload,
  TransformCollectionWithSelect,
  SelectType,
  TypedCollectionSelect,
} from 'payload'

import { deadlineStatus, matterLabel } from '../views/records'
import { formatDay, formatWhen, melbourneDay } from '../views/dates'
import { sourceMentions } from './dictionary'
import type { PeekViewer } from './peek'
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

/** Any record, as Payload returns it: an object with an id. */
type Named = object & { id: number }

/** A text field of a record, if it has one. */
const textOf = (doc: object, field: 'citation' | 'name' | 'reference' | 'summary' | 'title') => {
  const value: unknown = Object.getOwnPropertyDescriptor(doc, field)?.value
  return typeof value === 'string' ? value : undefined
}

/** What to call a record when another record refers to it. */
const labelOf = (type: PeekType, doc: Named): string => {
  switch (type) {
    case 'authorities': {
      return textOf(doc, 'citation') ?? ''
    }
    case 'deadlines': {
      return textOf(doc, 'summary') ?? ''
    }
    case 'matters': {
      return `${matterLabel({ id: doc.id, reference: textOf(doc, 'reference') ?? null })} · ${textOf(doc, 'title') ?? ''}`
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
      typeof fact === 'object' &&
      fact !== null &&
      ('refs' in fact ? fact.refs.length > 0 : Boolean(fact.text)),
  )

const text = (label: string, value: string | null | undefined): PeekFact | undefined =>
  value ? { label, text: value } : undefined
const refs = (label: string, list: PeekRef[]): PeekFact => ({ label, refs: list })

/** The words a select field shows for a stored value, taken from the field itself. */
const optionLabel = (payload: Payload, type: PeekType, field: string, value: unknown) => {
  if (typeof value !== 'string') return
  const config = payload.collections[type]?.config.flattenedFields.find((f) => f.name === field)
  const options = config && 'options' in config ? config.options : []
  const option = options.find((o) => (typeof o === 'string' ? o : o.value) === value)
  const label = typeof option === 'object' && typeof option.label === 'string' ? option.label : ''
  // A field listed as bare values shows them as stored, so they are made readable here.
  return label && label !== value ? label : readable(value)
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
  return `${trimmed.slice(0, 300).replace(/\s+\S*$/u, '')}…`
}

/** How to peek at one record type. */
export type PeekRecord = {
  find: (viewer: PeekViewer, id: number) => Promise<Peek | undefined>
}

/** How one record type is peeked at: the fields read, and how they are shown. */
const record = <K extends PeekType, S extends TypedCollectionSelect[K] & SelectType>(
  collection: K,
  select: S,
  build: (
    doc: TransformCollectionWithSelect<K, S>,
    viewer: PeekViewer,
  ) => Omit<Peek, 'ref'> | Promise<Omit<Peek, 'ref'>>,
): PeekRecord => ({
  /** The peek at one record, found with the viewer's own access, or nothing. */
  find: async (viewer: PeekViewer, id: number): Promise<Peek | undefined> => {
    const doc = await viewer.payload
      .findByID({
        collection,
        depth: 1,
        disableErrors: true,
        id,
        overrideAccess: false,
        // Related records are fetched with the same access, and only the fields that name them.
        populate: labelFields,
        select,
        user: viewer.user,
      })
      .catch(() => null)
    return doc ? { ref: selfRef(collection, doc), ...(await build(doc, viewer)) } : undefined
  },
})

/**
 * For each record type: the fields a peek reads, and how they are shown. A field that is not
 * listed here is never sent, so adding a field to a record type never adds it to its peek.
 * Each list includes the fields that name the record, for the peek's heading.
 */
export const peekRecords: Record<PeekType, PeekRecord> = {
  authorities: record(
    'authorities',
    { citation: true, kind: true, note: true, title: true, url: true },
    (doc, { payload }) => ({
      kind: 'Authority',
      gist: doc.title ?? undefined,
      facts: facts(
        text('Kind', optionLabel(payload, 'authorities', 'kind', doc.kind)),
        text('Link', doc.url),
      ),
      excerpt: excerptOf(doc.note),
    }),
  ),
  bodies: record('bodies', { kind: true, name: true, shortName: true }, (doc, { payload }) => ({
    kind: 'Body',
    gist: doc.shortName ?? undefined,
    facts: facts(text('Kind', optionLabel(payload, 'bodies', 'kind', doc.kind))),
  })),
  cases: record(
    'cases',
    { name: true, pseudonym: true, pseudonymous: true, summary: true },
    (doc) => ({
      kind: 'Case',
      facts: facts(doc.pseudonymous && text('Runs under the pseudonym', doc.pseudonym)),
      excerpt: excerptOf(doc.summary),
    }),
  ),
  deadlines: record(
    'deadlines',
    { dueOn: true, matter: true, metBy: true, owedBy: true, setBy: true, summary: true },
    (doc) => ({
      kind: 'Deadline',
      facts: facts(
        text(
          'Due',
          `${formatDay(melbourneDay(doc.dueOn))} (${deadlineStatus(doc, melbourneDay(new Date()))})`,
        ),
        refs('Owed by', partyRefs(doc.owedBy)),
        refs('Matters', refsOf('matters', doc.matter)),
        refs('Set by', refsOf('sources', doc.setBy)),
        refs('Met by', refsOf('sources', doc.metBy)),
      ),
    }),
  ),
  matters: record(
    'matters',
    {
      body: true,
      kind: true,
      outcome: true,
      outcomeOn: true,
      parent: true,
      reference: true,
      status: true,
      title: true,
    },
    (doc, { payload }) => ({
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
    }),
  ),
  people: record('people', { aliases: true, body: true, name: true, role: true }, (doc) => ({
    kind: 'Person',
    gist: doc.role ?? undefined,
    facts: facts(
      text('Also known as', (doc.aliases ?? []).join(', ')),
      refs('With', refsOf('bodies', doc.body)),
    ),
  })),
  sources: record(
    'sources',
    {
      // The case, matters and citations say what the summary's mentions can be.
      case: true,
      channel: true,
      citations: true,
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
    async (doc, viewer) => {
      const excerpt = excerptOf(doc.summary)
      // Mentions in a source's summary are peek links too, found as this viewer may see them.
      const { parts } = excerpt ? await sourceMentions(viewer, doc, excerpt) : { parts: [] }
      return {
        kind: 'Source',
        facts: facts(
          text(
            'When',
            formatWhen({ at: doc.occurredAt, by: doc.occurredBy, precision: doc.datePrecision }),
          ),
          refs('Kind', refsOf('terms', doc.kind)),
          text('Direction', optionLabel(viewer.payload, 'sources', 'direction', doc.direction)),
          text('Channel', optionLabel(viewer.payload, 'sources', 'channel', doc.channel)),
          refs('From', partyRefs(doc.from)),
          refs('To', partyRefs(doc.to ?? [])),
          refs('Matters', refsOf('matters', doc.matter)),
          refs('Part of', refsOf('sources', doc.partOf)),
        ),
        excerpt,
        ...(parts.some((part) => typeof part !== 'string') ? { excerptParts: parts } : {}),
      }
    },
  ),
  terms: record('terms', { list: true, meaning: true, name: true }, (doc, { payload }) => ({
    kind: 'Term',
    gist: optionLabel(payload, 'terms', 'list', doc.list),
    facts: [],
    excerpt: excerptOf(doc.meaning),
  })),
}

/** The record's own reference, the heading of its peek. */
export const selfRef = (type: PeekType, doc: Named): PeekRef => ({
  id: doc.id,
  label: labelOf(type, doc),
  type,
})
