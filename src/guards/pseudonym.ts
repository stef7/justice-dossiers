import { createHmac } from 'node:crypto'

import type { CollectionBeforeChangeHook, PayloadRequest } from 'payload'
import { ValidationError } from 'payload'

import { isOwner } from '../access/owner'

/**
 * Protected words are kept only as keyed hashes, so nobody reading the database, or Claude,
 * can read them back. A text is split into words the same way, and every run of as many
 * words as a protected entry has is hashed and compared.
 */

/** Words in a text: letters and digits, lower case, accents and widths made uniform. */
export const wordsOf = (text: string): string[] =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

const hash = (secret: string, words: string[]) =>
  `${words.length}:${createHmac('sha256', secret).update(words.join(' ')).digest('hex')}`

/** The stored form of protected entries, such as a name, an email address or a handle. */
export const protectEntries = (secret: string, entries: string[]): string[] =>
  entries
    .map(wordsOf)
    .filter((words) => words.length > 0)
    .map((words) => hash(secret, words))

/** Whether a text contains any protected entry. */
export const containsProtected = (secret: string, stored: string[], text: string): boolean => {
  if (stored.length === 0) return false
  const wanted = new Set(stored)
  const lengths = new Set(stored.map((entry) => Number(entry.split(':')[0])))
  const words = wordsOf(text)
  for (const length of lengths) {
    for (let start = 0; start + length <= words.length; start++) {
      if (wanted.has(hash(secret, words.slice(start, start + length)))) return true
    }
  }
  return false
}

/** Every piece of text in a record, with the path of the field it sits in. */
export const textsOf = (value: unknown, path = ''): { path: string; text: string }[] => {
  if (typeof value === 'string') return [{ path, text: value }]
  if (Array.isArray(value)) return value.flatMap((item, index) => textsOf(item, `${path}.${index}`))
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, item]) =>
      textsOf(item, path ? `${path}.${key}` : key),
    )
  }
  return []
}

type GuardedCase = { protectedWordHashes?: string[] | null; pseudonymous?: boolean | null }

const idOf = (value: unknown) =>
  value && typeof value === 'object' ? (value as { id: number | string }).id : value

/** The protected hashes of the pseudonymous cases among these. */
const storedFor = async (req: PayloadRequest, caseIds: unknown[]): Promise<string[]> => {
  const stored: string[] = []
  for (const id of caseIds.map(idOf).filter((value) => value != null)) {
    const found = (await req.payload
      .findByID({ collection: 'cases', depth: 0, id: id as number, overrideAccess: true, req })
      .catch(() => undefined)) as GuardedCase | undefined
    if (found?.pseudonymous) stored.push(...(found.protectedWordHashes ?? []))
  }
  return stored
}

const refuse = (collection: string, paths: string[], req: PayloadRequest) => {
  throw new ValidationError({
    collection,
    errors: paths.map((path) => ({
      message: 'This contains a protected word for this pseudonymous case. Take it out.',
      path,
    })),
    req,
  })
}

/**
 * Refuses a write to a record in a pseudonymous case when any of its text contains one of
 * the case's protected words.
 */
export const refuseProtectedWords: CollectionBeforeChangeHook = async ({
  collection,
  data,
  originalDoc,
  req,
}) => {
  const caseValue = data.case ?? (originalDoc as { case?: unknown } | undefined)?.case
  const stored = await storedFor(req, [caseValue].flat())
  if (stored.length === 0) return data
  const hits = textsOf(data)
    .filter(({ text }) => containsProtected(req.payload.secret, stored, text))
    .map(({ path }) => path)
  if (hits.length > 0) refuse(collection.slug, hits, req)
  return data
}

type CaseData = GuardedCase & {
  forgetProtectedWords?: boolean | null
  name?: unknown
  protectWords?: string[] | null
  summary?: unknown
}

/**
 * Keeps a case's protected words as hashes only: words typed into `protectWords` are hashed
 * and added, and never stored. Only an owner can forget them all. Then the case's own name
 * and summary get the same check as its records.
 */
export const guardCase: CollectionBeforeChangeHook = async ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  const incoming = data as CaseData
  const before =
    operation === 'update' && originalDoc
      ? (((await req.payload.db.findOne({
          collection: 'cases',
          req,
          where: { id: { equals: (originalDoc as { id: number }).id } },
        })) ?? {}) as GuardedCase)
      : {}
  const forget = Boolean(incoming.forgetProtectedWords) && (!req.user || isOwner(req.user))
  const kept = forget ? [] : (before.protectedWordHashes ?? [])
  const added = protectEntries(req.payload.secret, incoming.protectWords ?? [])
  const stored = [...new Set([...kept, ...added])]
  const { forgetProtectedWords: _forget, protectWords: _words, ...rest } = incoming
  const next = { ...rest, protectedWordCount: stored.length, protectedWordHashes: stored }

  const pseudonymous = next.pseudonymous ?? before.pseudonymous
  if (pseudonymous && stored.length > 0) {
    const hits = textsOf({ name: next.name, summary: next.summary })
      .filter(({ text }) => containsProtected(req.payload.secret, stored, text))
      .map(({ path }) => path)
    if (hits.length > 0) refuse(collection.slug, hits, req)
  }
  return next
}
