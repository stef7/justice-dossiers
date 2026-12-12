import type { Access, Field, PayloadRequest, SelectFieldSingleValidation, Where } from 'payload'

import { select } from 'payload/shared'

import type { Deadline, Matter, Media, Person, Source } from '../payload-types'
import type { CheckIn } from '../collections/checkIn'

import { isOwner } from './owner'

type CaseRow = { case?: unknown; core?: boolean | null }

const idOf = (value: unknown) =>
  value && typeof value === 'object' ? (value as { id: number | string }).id : value

/** The cases in which this user is in the core group. */
export const coreCases = (user: PayloadRequest['user']): (number | string)[] => {
  if (!user || user.collection !== 'users') return []
  const rows = ((user as { cases?: CaseRow[] | null }).cases ?? []) as CaseRow[]
  return rows
    .filter((row) => row.core)
    .map((row) => idOf(row.case))
    .filter((id): id is number | string => id != null)
}

/**
 * Who may see a record within its case: everyone on the case can see records for
 * everyone; a core record only the core group of one of its cases. An owner sees all.
 */
const audienceWhere = (user: PayloadRequest['user'], prefix = ''): Where => ({
  or: [
    { [`${prefix}audience`]: { not_equals: 'core' } },
    { [`${prefix}audience`]: { exists: false } },
    { [`${prefix}case`]: { in: coreCases(user) } },
  ],
})

/**
 * Narrows an access rule by audience. `readVersions` rules are given `version: true`, so the
 * rule also hides old versions saved while a record was core, and every version of a record
 * that is core now.
 */
export const withAudience =
  (base: Access, { version = false } = {}): Access =>
  async (args) => {
    const result = await base(args)
    if (result === false || isOwner(args.req.user)) return result
    // A version is hidden if it was core when saved, or if its record is core now.
    const where = version
      ? { and: [audienceWhere(args.req.user, 'version.'), audienceWhere(args.req.user, 'parent.')] }
      : audienceWhere(args.req.user)
    return result === true ? where : { and: [result as Where, where] }
  }

/** Only an owner, or the core group of the record's case, may mark a record core. */
const coreOnlyByCore = ((value, options) => {
  const { req, siblingData } = options
  // No user means the app itself is writing, such as a migration or a test.
  if (value !== 'core' || !req.user || isOwner(req.user)) return select(value, options)
  const mine = coreCases(req.user).map(String)
  const cases = [siblingData.case].flat().map(idOf)
  return cases.length > 0 && cases.every((id) => mine.includes(String(id)))
    ? select(value, options)
    : "Only the case's core group can mark a record core."
}) satisfies CheckIn<Deadline | Matter | Media | Person | Source, SelectFieldSingleValidation>

/** Who on the case may see this record. */
export const audienceField: Field = {
  name: 'audience',
  type: 'select',
  admin: {
    description: "Core: only people ticked as the case's core group can see this record.",
    position: 'sidebar',
  },
  defaultValue: 'everyone',
  options: [
    { label: 'Everyone on the case', value: 'everyone' },
    { label: 'Core group only', value: 'core' },
  ],
  validate: coreOnlyByCore,
}
