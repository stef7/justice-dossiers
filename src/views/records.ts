import type { Payload, PayloadRequest } from 'payload'

import type { Case, Deadline, Matter, Source } from '../payload-types'
import { channelsWithoutOriginals } from '../collections/sourceOptions'
import { melbourneDay } from './dates'
import type { When } from './dates'

/** Who is looking. Every query runs with their access, so they only see their own cases. */
export type Viewer = { payload: Payload; user: PayloadRequest['user'] }

export const asViewer = ({ user }: Viewer) => ({ depth: 1, overrideAccess: false, user }) as const

/** Only records in this case, when one is given; every case the viewer can see otherwise. */
export const inCase = (caseId: number | undefined) =>
  caseId === undefined ? [] : [{ case: { equals: caseId } }]

export type MatterRef = Pick<Matter, 'id' | 'reference' | 'shortName' | 'title'>

type MatterNames = Pick<Matter, 'reference' | 'title'> & Partial<Pick<Matter, 'shortName'>>

/** Our short name for a matter, else the body's reference: whichever is set. */
const shortLabel = ({ reference, shortName }: MatterNames) => shortName || reference || null

/**
 * What to call a matter in a short list column: our short name, else the body's reference, else
 * its title. Nothing when there is no matter.
 */
export const matterLabel = (matter: MatterNames | null | undefined) =>
  matter ? (shortLabel(matter) ?? matter.title) : null

/** A matter's full name: its short label and title, or just the title when it has neither. */
export const matterName = (matter: MatterNames) => {
  const label = shortLabel(matter)
  return label ? `${label} · ${matter.title}` : matter.title
}
export type CaseRef = Pick<Case, 'id' | 'name'>

/**
 * The matter to show for a record: the one asked for, if it is among the record's
 * matters, or else the first one listed.
 */
export const matterRef = (value: unknown, prefer?: number): MatterRef | undefined => {
  const matters = (Array.isArray(value) ? value : [value]).filter(
    (item): item is MatterRef => typeof item === 'object' && item !== null,
  )
  return matters.find((matter) => matter.id === prefer) ?? matters[0]
}
const caseRef = (value: number | CaseRef | null | undefined): CaseRef | undefined =>
  typeof value === 'object' && value ? value : undefined

/** Who owes a deadline, by name: a person in the case or a body. */
export type PartyRef = { id: number; kind: 'body' | 'person'; name: string }

export const partyRef = (value: Deadline['owedBy'] | null | undefined): PartyRef | undefined =>
  value && typeof value.value === 'object'
    ? {
        id: value.value.id,
        kind: value.relationTo === 'people' ? 'person' : 'body',
        name: value.value.name,
      }
    : undefined

/** Deadline queries show who owes each one by name. */
export const owedByPopulate = { bodies: { name: true }, people: { name: true } } as const

/**
 * How a deadline stands: still open (outstanding, or overdue once its day has passed), or ended,
 * because a source met it, a later deadline replaced it, or it was closed without being met.
 */
export type DeadlineStatus =
  | 'letPass'
  | 'met'
  | 'noLongerApplies'
  | 'outstanding'
  | 'overdue'
  | 'replaced'

/** What each status says, where a deadline is listed. */
export const statusLabel = {
  letPass: 'let pass',
  met: 'met',
  noLongerApplies: 'no longer applies',
  outstanding: 'outstanding',
  overdue: 'overdue',
  replaced: 'replaced by a later date',
} as const satisfies Record<DeadlineStatus, string>

/** Whether a deadline has ended, one way or another, so nothing more is owed on it. */
export const hasEnded = (status: DeadlineStatus) => status !== 'outstanding' && status !== 'overdue'

export const deadlineStatus = (
  deadline: Pick<Deadline, 'closedAs' | 'dueOn' | 'metBy' | 'replacedBy'>,
  today: string,
): DeadlineStatus => {
  if (deadline.metBy != null) return 'met'
  if (deadline.replacedBy != null) return 'replaced'
  if (deadline.closedAs) return deadline.closedAs
  return melbourneDay(deadline.dueOn) < today ? 'overdue' : 'outstanding'
}

export type OutstandingDeadline = {
  case?: CaseRef | undefined
  dueDay: string
  id: number
  matter?: MatterRef | undefined
  owedBy?: PartyRef | undefined
  summary: string
}

/** Every deadline still open, in one case or every case the viewer can see, soonest first. */
export const outstandingDeadlines = async (
  viewer: Viewer,
  caseId?: number,
): Promise<OutstandingDeadline[]> => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'deadlines',
    pagination: false,
    populate: {
      cases: { name: true },
      matters: { reference: true, shortName: true, title: true },
      ...owedByPopulate,
    },
    select: { case: true, dueOn: true, matter: true, owedBy: true, summary: true },
    sort: 'dueOn',
    where: {
      and: [
        { metBy: { exists: false } },
        { replacedBy: { exists: false } },
        { closedAs: { exists: false } },
        ...inCase(caseId),
      ],
    },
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

/** A matter in a case's list, with the matter it arises from, if any. */
export type CaseMatter = MatterRef & { parent?: Matter['parent'] }

/** The matters in one case, by reference, then title. */
export const caseMatters = async (viewer: Viewer, caseId: number): Promise<CaseMatter[]> => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'matters',
    depth: 0,
    pagination: false,
    select: { parent: true, reference: true, shortName: true, title: true },
    sort: ['reference', 'title'],
    where: { case: { equals: caseId } },
  })
  return docs
}

/** How many of the viewer's sources have, or should have, an original: calls and meetings count once a recording is attached. */
export const sourcesWithOriginals = async (viewer: Viewer, caseId?: number): Promise<number> =>
  (
    await viewer.payload.count({
      collection: 'sources',
      overrideAccess: false,
      user: viewer.user,
      where: {
        and: [
          {
            or: [
              { channel: { not_in: channelsWithoutOriginals } },
              { channel: { exists: false } },
              { file: { exists: true } },
            ],
          },
          ...inCase(caseId),
        ],
      },
    })
  ).totalDocs

export type MissingOriginal = {
  case?: CaseRef | undefined
  channel: Source['channel']
  id: number
  matter?: MatterRef | undefined
  when: When
  title: string
}

/**
 * Every source whose original document is not stored yet, in one case or every case the viewer
 * can see, oldest first. Calls and meetings are left out, as an original for them is optional.
 */
export const missingOriginals = async (
  viewer: Viewer,
  caseId?: number,
): Promise<MissingOriginal[]> => {
  const { docs } = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'sources',
    pagination: false,
    populate: { cases: { name: true }, matters: { reference: true, shortName: true, title: true } },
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
        ...inCase(caseId),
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
