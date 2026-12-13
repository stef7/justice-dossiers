import type { Where } from 'payload'

import type { When } from '../views/dates'
import { inCase, matterName } from '../views/records'
import type { CaseRef } from '../views/records'
import { linkMentions } from './mentions'
import type { KnownAct, MentionEntry, TextPart, Unplaced } from './mentions'
import type { PeekViewer } from './peek'
import type { PeekRef } from './shape'

const asViewer = ({ user }: PeekViewer) =>
  ({ depth: 0, overrideAccess: false, pagination: false, user }) as const

/**
 * Every name and reference a text in this case may mention, among the records the viewer can
 * read: the case's people and matters, and the bodies and authorities shared by every case.
 * A same-named person in another case is never a candidate.
 */
export const mentionEntries = async (
  viewer: PeekViewer,
  caseId: number,
): Promise<MentionEntry[]> => {
  const { payload } = viewer
  const [people, matters, bodies, authorities] = await Promise.all([
    payload.find({
      ...asViewer(viewer),
      collection: 'people',
      select: { aliases: true, name: true },
      where: { case: { in: [caseId] } },
    }),
    payload.find({
      ...asViewer(viewer),
      collection: 'matters',
      select: { otherReferences: true, reference: true, shortName: true, title: true },
      where: { case: { equals: caseId } },
    }),
    payload.find({
      ...asViewer(viewer),
      collection: 'bodies',
      select: { name: true, shortName: true },
    }),
    payload.find({ ...asViewer(viewer), collection: 'authorities', select: { citation: true } }),
  ])
  const entries: MentionEntry[] = []
  const add = (ref: PeekRef, ...phrases: (null | string | undefined)[]) => {
    for (const phrase of phrases) if (phrase) entries.push({ phrase, ref })
  }
  for (const doc of people.docs) {
    add({ id: doc.id, label: doc.name, type: 'people' }, doc.name, ...(doc.aliases ?? []))
  }
  for (const matter of matters.docs) {
    add(
      { id: matter.id, label: matterName(matter), type: 'matters' },
      matter.reference,
      ...(matter.otherReferences ?? []),
    )
  }
  for (const doc of bodies.docs) {
    add({ id: doc.id, label: doc.name, type: 'bodies' }, doc.name, doc.shortName)
  }
  for (const doc of authorities.docs) {
    add({ id: doc.id, label: doc.citation, type: 'authorities' }, doc.citation)
  }
  return entries
}

/** The id of a related record, whether it was fetched or left as a bare id. */
const idOf = (value: unknown): number | undefined => {
  if (typeof value === 'number') return value
  if (typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'number')
    return value.id
  return undefined
}

/**
 * Every Act the viewer can read, with the names a text may call it by and the sections
 * recorded for it, so a section mention can be placed by the Act named next to it.
 */
export const knownActs = async (viewer: PeekViewer): Promise<KnownAct[]> => {
  const { payload } = viewer
  const [acts, provisions] = await Promise.all([
    payload.find({
      ...asViewer(viewer),
      collection: 'authorities',
      select: { citation: true, shortName: true, title: true },
      where: { kind: { equals: 'legislation' } },
    }),
    payload.find({
      ...asViewer(viewer),
      collection: 'provisions',
      select: { authority: true, section: true },
    }),
  ])
  return acts.docs.map((doc) => ({
    names: [doc.citation, doc.title, doc.shortName].filter((name) => typeof name === 'string'),
    ref: { id: doc.id, label: doc.citation, type: 'authorities' as const },
    sections: provisions.docs
      .filter((item) => idOf(item.authority) === doc.id)
      .map((item) => ({ id: item.id, section: item.section })),
  }))
}

type Citing = { citations?: { authority: unknown }[] | null }
/** The Acts a source cites, itself or through its matters, that the viewer can read. */
export const citedActs = async (
  viewer: PeekViewer,
  source: Citing & { matter?: unknown },
): Promise<PeekRef[]> => {
  const matterIds = (Array.isArray(source.matter) ? source.matter : [source.matter])
    .map((value) => idOf(value))
    .filter((id) => id !== undefined)
  const matters =
    matterIds.length > 0
      ? (
          await viewer.payload.find({
            ...asViewer(viewer),
            collection: 'matters',
            select: { citations: true },
            where: { id: { in: matterIds } },
          })
        ).docs
      : []
  const ids = [source, ...matters]
    .flatMap((record: Citing) => record.citations ?? [])
    .map((citation) => idOf(citation.authority))
    .filter((id) => id !== undefined)
  if (ids.length === 0) return []
  const where: Where = { and: [{ id: { in: ids } }, { kind: { equals: 'legislation' } }] }
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'authorities',
    select: { citation: true },
    where,
  })
  return docs.map((doc) => ({ id: doc.id, label: doc.citation, type: 'authorities' as const }))
}

/** What texts in one case can mention: its names, and the Acts a section can belong to. */
type Dictionary = { acts: KnownAct[]; entries: MentionEntry[] }

/** Names already gathered for a case, so many texts in one case are matched with one lookup. */
export type EntriesByCase = Map<number, Promise<Dictionary>>

const dictionary = async (viewer: PeekViewer, caseId: number): Promise<Dictionary> => {
  const [entries, acts] = await Promise.all([mentionEntries(viewer, caseId), knownActs(viewer)])
  return { acts, entries }
}

/** A source's own text, or its summary, with the records it mentions found. */
export const sourceMentions = async (
  viewer: PeekViewer,
  source: Citing & { case?: unknown; matter?: unknown },
  text: string,
  byCase: EntriesByCase = new Map(),
): Promise<{ parts: TextPart[]; unplaced: Unplaced[] }> => {
  const caseId = idOf(source.case)
  if (caseId == null || !text) return { parts: text ? [text] : [], unplaced: [] }
  let cached = byCase.get(caseId)
  if (!cached) {
    cached = dictionary(viewer, caseId)
    byCase.set(caseId, cached)
  }
  const [{ acts, entries }, cited] = await Promise.all([cached, citedActs(viewer, source)])
  return linkMentions(text, entries, cited, acts)
}

export type UnplacedMention = Unplaced & {
  /** The source's case, when the viewer can read it. */
  case?: CaseRef | undefined
  field: 'summary' | 'text'
  source: PeekRef
  /** When the source happened. */
  when: When
}

/** The ids of the authorities a record cites. */
const citedIds = (record: Citing) =>
  (record.citations ?? [])
    .map((citation) => idOf(citation.authority))
    .filter((id) => id !== undefined)

/**
 * The Acts a source cites, itself or through its matters, worked out from records already
 * fetched: the citations of every matter, and the Acts the viewer can read.
 */
const citedFrom = (
  source: Citing & { matter?: unknown },
  matterCitations: Map<number, number[]>,
  acts: KnownAct[],
) => {
  const ids = new Set([
    ...citedIds(source),
    ...(Array.isArray(source.matter) ? source.matter : [source.matter])
      .map((value) => idOf(value))
      .flatMap((id) => (id === undefined ? [] : (matterCitations.get(id) ?? []))),
  ])
  return acts.filter((act) => ids.has(act.ref.id)).map((act) => act.ref)
}

/** What each matter the viewer can read cites, by matter. */
const citationsByMatter = async (viewer: PeekViewer, caseId?: number) => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'matters',
    select: { citations: true },
    where: { and: inCase(caseId) },
  })
  return new Map(docs.map((doc) => [doc.id, citedIds(doc)]))
}

/** The viewer's sources that have text or a summary, oldest first. */
const sourcesWithText = async (viewer: PeekViewer, caseId?: number) =>
  (
    await viewer.payload.find({
      ...asViewer(viewer),
      collection: 'sources',
      select: {
        case: true,
        citations: true,
        datePrecision: true,
        matter: true,
        occurredAt: true,
        occurredBy: true,
        summary: true,
        text: true,
        title: true,
      },
      sort: 'occurredAt',
      where: {
        and: [
          { or: [{ text: { exists: true } }, { summary: { exists: true } }] },
          ...inCase(caseId),
        ],
      },
    })
  ).docs

/** The cases the viewer can read, by id. */
const casesById = async (viewer: PeekViewer) => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'cases',
    select: { name: true },
  })
  return new Map(docs.map((doc) => [doc.id, { id: doc.id, name: doc.name }]))
}

/** The names and Acts for each of these cases, fetched together. */
const dictionaries = async (viewer: PeekViewer, cases: unknown[]) => {
  const ids = [...new Set(cases.map((value) => idOf(value)).filter((id) => id !== undefined))]
  return new Map(
    await Promise.all(ids.map(async (id) => [id, await dictionary(viewer, id)] as const)),
  )
}

/**
 * Every mention in the viewer's sources that could not be linked, to sort out by hand. The
 * names, Acts and matter citations are fetched once for the whole list, not once per source.
 */
export const unplacedMentions = async (
  viewer: PeekViewer,
  caseId?: number,
): Promise<UnplacedMention[]> => {
  const [docs, matterCitations, cases] = await Promise.all([
    sourcesWithText(viewer, caseId),
    citationsByMatter(viewer, caseId),
    casesById(viewer),
  ])
  const byCase = await dictionaries(
    viewer,
    docs.map((doc) => doc.case),
  )
  return docs.flatMap((doc) => {
    const id = idOf(doc.case) ?? -1
    const found = byCase.get(id)
    if (!found) return []
    const source = { id: doc.id, label: doc.title, type: 'sources' as const }
    const where = {
      case: cases.get(id),
      source,
      when: { at: doc.occurredAt, by: doc.occurredBy, precision: doc.datePrecision },
    }
    const cited = citedFrom(doc, matterCitations, found.acts)
    return (['summary', 'text'] as const).flatMap((field) => {
      const text = doc[field]
      if (!text) return []
      const { unplaced } = linkMentions(text, found.entries, cited, found.acts)
      return unplaced.map((item) => ({ ...item, ...where, field }))
    })
  })
}
