import type { PeekRef } from './shape'

/**
 * Mentions of records inside text, found when the text is shown. The stored text never changes:
 * this only says which words name which record, so they can be shown as peek links.
 */

/** A name or reference that stands for a record, such as a person's alias or a matter's reference. */
export type MentionEntry = { phrase: string; ref: PeekRef }

/** A run of text: plain words, or words that name a record. */
export type TextPart = string | { ref: PeekRef; text: string }

/** Why a mention was left as plain words. */
export type UnplacedReason = 'ambiguous' | 'no-act' | 'several-acts'

export type Unplaced = { reason: UnplacedReason; text: string }

/** Names shorter than this are too likely to match ordinary words. */
export const shortestPhrase = 3

/** "s 15", "s. 15(5)(b)", "section 24AB(6)", "ss 27": a section of an Act. */
const section = String.raw`\b(?:ss?\.?|sections?)\s+(?<number>\d+[A-Z]{0,3}(?:\([0-9A-Za-z]{1,4}\))*)`

const escape = (value: string) => value.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&')
const letterOrDigit = String.raw`[\p{L}\p{N}]`

const sameRecord = (a: PeekRef, b: PeekRef) => a.type === b.type && a.id === b.id

/** Each name, with its spacing tidied, and the records it can stand for. */
const recordsByPhrase = (entries: MentionEntry[]) => {
  const byPhrase = new Map<string, PeekRef[]>()
  for (const { phrase, ref } of entries) {
    const key = phrase.trim().replaceAll(/\s+/gu, ' ')
    if (key.length < shortestPhrase) continue
    const refs = byPhrase.get(key) ?? []
    if (!refs.some((known) => sameRecord(known, ref))) refs.push(ref)
    byPhrase.set(key, refs)
  }
  return byPhrase
}

/** One pattern for sections and every name, longest name first so it wins an overlap. */
const mentionPattern = (phrases: Iterable<string>) => {
  const longestFirst = [...phrases].toSorted((a, b) => b.length - a.length)
  const names =
    longestFirst.length > 0
      ? `(?<![\\p{L}\\p{N}])(?<name>${longestFirst.map((p) => escape(p).replaceAll(' ', '\\s+')).join('|')})(?!${letterOrDigit})`
      : undefined
  return new RegExp([`(?<section>${section})`, names].filter(Boolean).join('|'), 'gu')
}

/**
 * The text split into plain words and mentions, with the mentions that could not be placed.
 *
 * - Whole words only, and the longest name wins where names overlap.
 * - A name that stands for two different records is left plain: it is ambiguous.
 * - A section is linked to the Act when exactly one Act is in `acts`, the Acts the record
 *   and its matters cite; with none or several, it is left plain.
 */
export const linkMentions = (
  text: string,
  entries: MentionEntry[],
  acts: PeekRef[] = [],
): { parts: TextPart[]; unplaced: Unplaced[] } => {
  const byPhrase = recordsByPhrase(entries)
  const pattern = mentionPattern(byPhrase.keys())

  const parts: TextPart[] = []
  const unplaced: Unplaced[] = []
  let at = 0
  const plain = (end: number) => {
    if (end > at) parts.push(text.slice(at, end))
  }

  for (const match of text.matchAll(pattern)) {
    const words = match[0]
    const index = match.index ?? 0
    let ref: PeekRef | undefined
    if (match.groups?.['section']) {
      const [act] = acts
      if (acts.length === 1 && act) {
        ref = { ...act, label: `${act.label}, s ${match.groups['number']}` }
      } else {
        unplaced.push({ reason: acts.length > 0 ? 'several-acts' : 'no-act', text: words })
      }
    } else {
      const refs = byPhrase.get(words.replaceAll(/\s+/gu, ' ')) ?? []
      if (refs.length === 1) ref = refs[0]
      else unplaced.push({ reason: 'ambiguous', text: words })
    }
    if (!ref) continue
    plain(index)
    parts.push({ ref, text: words })
    at = index + words.length
  }
  plain(text.length)
  return { parts, unplaced }
}
