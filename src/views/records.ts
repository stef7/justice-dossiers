import type { Payload, PayloadRequest, Where } from 'payload'

import type { Case, Deadline, Matter, Source } from '../payload-types'
import { channelsWithoutOriginals } from '../collections/sourceOptions'
import { melbourneDay, type When } from './dates'

/** Who is looking. Every query runs with their access, so they only see their own cases. */
export type Viewer = { payload: Payload; user: PayloadRequest['user'] }

const asViewer = ({ user }: Viewer) => ({ depth: 1, overrideAccess: false, user }) as const

type MatterRef = Pick<Matter, 'id' | 'reference' | 'title'>

/**
 * What to call a matter in a list: the body's reference, or its number here if it gave none.
 * Nothing when there is no matter.
 */
export const matterLabel = (matter: Pick<Matter, 'id' | 'reference'> | null | undefined) =>
  matter ? matter.reference || `Matter #${matter.id}` : null
type CaseRef = Pick<Case, 'id' | 'name'>

/**
 * The matter to show for a record: the one asked for, if it is among the record's
 * matters, or else the first one listed.
 */
const matterRef = (value: unknown, prefer?: number): MatterRef | undefined => {
  const matters = (Array.isArray(value) ? value : [value]).filter(
    (item): item is MatterRef => typeof item === 'object' && item !== null,
  )
  return matters.find((matter) => matter.id === prefer) ?? matters[0]
}
const caseRef = (value: number | CaseRef | null | undefined): CaseRef | undefined =>
  typeof value === 'object' && value ? value : undefined

/** Who owes a deadline, by name: a person in the case or a body. */
export type PartyRef = { id: number; kind: 'body' | 'person'; name: string }

const partyRef = (value: Deadline['owedBy'] | null | undefined): PartyRef | undefined =>
  value && typeof value.value === 'object'
    ? {
        id: value.value.id,
        kind: value.relationTo === 'people' ? 'person' : 'body',
        name: value.value.name,
      }
    : undefined

/** Deadline queries show who owes each one by name. */
const owedByPopulate = { bodies: { name: true }, people: { name: true } } as const

export type DeadlineStatus = 'met' | 'overdue' | 'outstanding'

/** A deadline is outstanding until a source meets it, and overdue once its day has passed. */
export const deadlineStatus = (
  deadline: Pick<Deadline, 'dueOn' | 'metBy'>,
  today: string,
): DeadlineStatus =>
  deadline.metBy == null
    ? melbourneDay(deadline.dueOn) < today
      ? 'overdue'
      : 'outstanding'
    : 'met'

export type OutstandingDeadline = {
  case?: CaseRef
  dueDay: string
  id: number
  matter?: MatterRef
  owedBy?: PartyRef
  summary: string
}

/** Every deadline not yet met, in every case the viewer can see, soonest first. */
export const outstandingDeadlines = async (viewer: Viewer): Promise<OutstandingDeadline[]> => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'deadlines',
    pagination: false,
    populate: {
      cases: { name: true },
      matters: { reference: true, title: true },
      ...owedByPopulate,
    },
    select: { case: true, dueOn: true, matter: true, owedBy: true, summary: true },
    sort: 'dueOn',
    where: { metBy: { exists: false } },
  })
  return docs.map((doc) => ({
    case: caseRef(doc.case),
    dueDay: melbourneDay(doc.dueOn),
    id: doc.id,
    matter: matterRef(doc.matter),
    owedBy: partyRef(doc.owedBy),
    summary: doc.summary,
  }))
}

/** The cases the viewer can see, by name. */
export const visibleCases = async (viewer: Viewer): Promise<CaseRef[]> => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'cases',
    depth: 0,
    pagination: false,
    select: { name: true },
    sort: 'name',
  })
  return docs
}

/** The matters in one case, by reference, then title. */
export const caseMatters = async (viewer: Viewer, caseId: number): Promise<MatterRef[]> => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'matters',
    depth: 0,
    pagination: false,
    select: { reference: true, title: true },
    sort: ['reference', 'title'],
    where: { case: { equals: caseId } },
  })
  return docs
}

export type TimelineEntry =
  | {
      at: null | string
      by: null | string
      channel: Source['channel']
      direction: Source['direction']
      id: number
      kind: 'source'
      precision: Source['datePrecision']
      matter?: MatterRef
      title: string
    }
  | {
      at: string
      id: number
      kind: 'deadline'
      matter?: MatterRef
      owedBy?: PartyRef
      status: DeadlineStatus
      summary: string
    }

const matterPopulate = { matters: { reference: true, title: true } } as const

/** A case's sources, as timeline entries. */
const sourceEntries = async (viewer: Viewer, where: Where, matterId?: number) => {
  const sources = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'sources',
    pagination: false,
    populate: matterPopulate,
    select: {
      channel: true,
      datePrecision: true,
      direction: true,
      matter: true,
      occurredAt: true,
      occurredBy: true,
      title: true,
    },
    where,
  })
  return sources.docs.map((doc): TimelineEntry => ({
    at: doc.occurredAt ?? null,
    by: doc.occurredBy ?? null,
    channel: doc.channel,
    direction: doc.direction,
    id: doc.id,
    kind: 'source',
    precision: doc.datePrecision,
    matter: matterRef(doc.matter, matterId),
    title: doc.title,
  }))
}

/** A case's deadlines, as timeline entries on the day they fall due. */
const deadlineEntries = async (viewer: Viewer, where: Where, today: string, matterId?: number) => {
  const deadlines = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'deadlines',
    pagination: false,
    populate: { ...matterPopulate, ...owedByPopulate },
    select: { dueOn: true, matter: true, metBy: true, owedBy: true, summary: true },
    where,
  })
  return deadlines.docs.map((doc): TimelineEntry => ({
    at: doc.dueOn,
    id: doc.id,
    kind: 'deadline',
    matter: matterRef(doc.matter, matterId),
    owedBy: partyRef(doc.owedBy),
    status: deadlineStatus(doc, today),
    summary: doc.summary,
  }))
}

/**
 * Oldest first, with unknown dates last. On the same moment, what happened comes before
 * what fell due.
 */
const byTime = (a: TimelineEntry, b: TimelineEntry) =>
  (time(a.at) === time(b.at) ? 0 : time(a.at) - time(b.at)) ||
  Number(a.kind === 'deadline') - Number(b.kind === 'deadline')

/**
 * One case's sources, and its deadlines on the day they fall due, in date order. With a matter,
 * only that matter's. Nothing is returned for a case the viewer cannot see.
 */
export const caseTimeline = async (
  viewer: Viewer,
  { caseId, matterId, today }: { caseId: number; matterId?: number; today: string },
): Promise<TimelineEntry[]> => {
  const where: Where = {
    and: [
      { case: { equals: caseId } },
      ...(matterId === undefined ? [] : ([{ matter: { equals: matterId } }] as Where[])),
    ],
  }
  const [sources, deadlines] = await Promise.all([
    sourceEntries(viewer, where, matterId),
    deadlineEntries(viewer, where, today, matterId),
  ])
  return [...sources, ...deadlines].toSorted(byTime)
}

/** A moment to sort by: an unknown one sorts after every known one. */
const time = (at: null | string) => (at ? Date.parse(at) : Number.POSITIVE_INFINITY)

/**
 * Channels where an original is optional: a call or a meeting often has only notes, but a
 * recording can still be attached to its source, and then counts as a stored original.
 */

/** How many of the viewer's sources have, or should have, an original: calls and meetings count once a recording is attached. */
export const sourcesWithOriginals = async (viewer: Viewer): Promise<number> =>
  (
    await viewer.payload.count({
      collection: 'sources',
      overrideAccess: false,
      user: viewer.user,
      where: {
        or: [
          { channel: { not_in: channelsWithoutOriginals } },
          { channel: { exists: false } },
          { file: { exists: true } },
        ],
      },
    })
  ).totalDocs

export type MissingOriginal = {
  case?: CaseRef
  channel: Source['channel']
  id: number
  matter?: MatterRef
  when: When
  title: string
}

/**
 * Every source whose original document is not stored yet, in every case the viewer can see,
 * oldest first. Calls and meetings are left out, as an original for them is optional.
 */
export const missingOriginals = async (viewer: Viewer): Promise<MissingOriginal[]> => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'sources',
    pagination: false,
    populate: { cases: { name: true }, matters: { reference: true, title: true } },
    select: {
      case: true,
      channel: true,
      datePrecision: true,
      matter: true,
      occurredAt: true,
      occurredBy: true,
      title: true,
    },
    sort: 'occurredAt',
    where: {
      and: [
        { file: { exists: false } },
        {
          or: [{ channel: { not_in: channelsWithoutOriginals } }, { channel: { exists: false } }],
        },
      ],
    },
  })
  return docs.map((doc) => ({
    case: caseRef(doc.case),
    channel: doc.channel,
    id: doc.id,
    matter: matterRef(doc.matter),
    title: doc.title,
    when: { at: doc.occurredAt, by: doc.occurredBy, precision: doc.datePrecision },
  }))
}
