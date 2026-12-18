import type { PeekRef } from './shape';

/**
 * Mentions of records inside text, found when the text is shown. The stored text never changes:
 * this only says which words name which record, so they can be shown as peek links.
 */

/** A name or reference that stands for a record, such as a person's alias or a matter's reference. */
export type MentionEntry = { phrase: string; ref: PeekRef };

/** A run of text: plain words, or words that name a record. */
export type TextPart = string | { ref: PeekRef; text: string };

/** Why a mention was left as plain words. */
export type UnplacedReason = 'ambiguous' | 'no-act' | 'several-acts';

export type Unplaced = { reason: UnplacedReason; text: string };

/** Why a mention is not linked, and what would fix it, as the Missing links screen and the connector say it. */
export const unplacedReasons = {
  ambiguous: 'Fits more than one record. Make one name or alias more specific.',
  'no-act': 'No Act is cited. Cite the Act on the source or its matter.',
  'several-acts': 'Several Acts are cited, so the section could be in either.',
} as const satisfies Record<UnplacedReason, string>;

/** Names shorter than this are too likely to match ordinary words. */
export const shortestPhrase = 3;

/** A section number with its pinpoint: "15", "24AB", "47F(1)(b)". */
const sectionNumber = String.raw`\d+[A-Z]{0,3}(?:\([0-9A-Za-z]{1,4}\))*`;

/** A further number in a range or list: a whole section, or a pinpoint alone as in "20(2)–(3)". */
const furtherNumber = String.raw`${sectionNumber}|(?:\([0-9A-Za-z]{1,4}\))+`;

/** What joins the numbers of a range or list: "27–29", "27, 28 and 30". */
const joiner = String.raw`\s*[-–,]\s*|\s+(?:and|or|to)\s+`;

/**
 * "s 15", "S. 15(5)(b)", "Section 24AB(6)", "ss 27–29": a section of an Act, in any capitals,
 * with any more numbers after it. Never the "s" ending a word after an apostrophe, as in
 * "Alex's 2 letters".
 */
const section = String.raw`(?<![\p{L}\p{N}'’])(?<word>ss?\.?|sections?)\s+(?<number>${sectionNumber})(?<more>(?:(?:${joiner})(?:${furtherNumber}))*)`;

/** Each further number after the first, with the words joining it on. */
const moreNumbers = new RegExp(String.raw`(?<join>${joiner})(?<number>${furtherNumber})`, 'giu');

const escape = (value: string) => value.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const letterOrDigit = String.raw`[\p{L}\p{N}]`;

const sameRecord = (a: PeekRef, b: PeekRef) => a.type === b.type && a.id === b.id;

/** An Act a section can belong to: the names it goes by, and the sections recorded for it. */
export type KnownAct = {
  names: string[];
  ref: PeekRef;
  sections: { id: number; section: string }[];
};

/** How far after, and before, "s 17" to look for the name of its Act. */
const lookAfter = 60;
const lookBefore = 45;

/** Where each Act is named in a run of words: its first naming, or its last. */
const actsNamedIn = (words: string, acts: KnownAct[], which: 'first' | 'last') =>
  acts.flatMap((act) => {
    const names = act.names
      .map((name) => name.trim().replaceAll(/\s+/gu, ' '))
      .filter((name) => name.length >= shortestPhrase)
      .map((name) => escape(name).replaceAll(' ', String.raw`\s+`));
    if (names.length === 0) return [];
    const pattern = new RegExp(
      `(?<!${letterOrDigit})(?:${names.join('|')})(?!${letterOrDigit})`,
      'giu',
    );
    const at = [...words.matchAll(pattern)].map((match) => match.index);
    const index = which === 'first' ? at[0] : at.at(-1);
    return index === undefined ? [] : [{ act: act.ref, index }];
  });

/** The Act named just after a section, or else just before it, nearest first. */
const actNamedNear = (text: string, start: number, end: number, known: KnownAct[]) => {
  const [after] = actsNamedIn(text.slice(end, end + lookAfter), known, 'first').toSorted(
    (a, b) => a.index - b.index,
  );
  if (after) return after.act;
  const [before] = actsNamedIn(
    text.slice(Math.max(0, start - lookBefore), start),
    known,
    'last',
  ).toSorted((a, b) => b.index - a.index);
  return before?.act;
};

/** The Act a section belongs to: the one named next to it, or else the one Act the record cites. */
const actOf = (
  text: string,
  match: RegExpExecArray | RegExpMatchArray,
  cited: PeekRef[],
  known: KnownAct[],
) => {
  const start = match.index ?? 0;
  const [onlyCited] = cited.length === 1 ? cited : [];
  const act = actNamedNear(text, start, start + match[0].length, known) ?? onlyCited;
  if (act) return act;
  return cited.length > 0 ? 'several-acts' : 'no-act';
};

/** What one section number stands for: its own record when recorded for the Act, else the Act. */
const sectionRef = (act: PeekRef, number: string, known: KnownAct[]) => {
  const base = number.replace(/\(.*$/u, '').toUpperCase();
  const recorded = known
    .find((candidate) => sameRecord(candidate.ref, act))
    ?.sections.find((item) => item.section.trim().toUpperCase() === base);
  return recorded
    ? ({ id: recorded.id, label: `s ${number}`, type: 'provisions' } satisfies PeekRef)
    : { ...act, label: `${act.label}, s ${number}` };
};

/** The section a further number names: itself, or for a pinpoint alone, the one before with its last pinpoints swapped. */
const withPinpoint = (previous: string, further: string) => {
  if (!further.startsWith('(')) return further;
  const swapped = further.split('(').length - 1;
  const kept = previous.split('(').slice(0, -swapped);
  return kept.length > 0 ? `${kept.join('(')}${further}` : further;
};

/**
 * A section mention as links, one for each number in it, all in the same Act. A range or list
 * after "s" or "section" counts only when joined by a dash, so "s 5, 12 people" stays one link.
 */
const placeSection = (
  text: string,
  match: RegExpExecArray | RegExpMatchArray,
  cited: PeekRef[],
  known: KnownAct[],
) => {
  const act = actOf(text, match, cited, known);
  if (typeof act === 'string') return act;
  const { more = '', number = '', word = '' } = match.groups ?? {};
  const plural = /^(?:ss|sections)/iu.test(word);
  const parts: TextPart[] = [
    { ref: sectionRef(act, number, known), text: match[0].slice(0, match[0].length - more.length) },
  ];
  let previous = number;
  for (const next of more.matchAll(moreNumbers)) {
    const { join = '', number: further = '' } = next.groups ?? {};
    if (!plural && !/[-–]/u.test(join)) break;
    previous = withPinpoint(previous, further);
    parts.push(join, { ref: sectionRef(act, previous, known), text: further });
  }
  return parts;
};

/**
 * How a name is looked up: spacing tidied, and capitals ignored when it has two or more words.
 * A one-word name keeps its capitals, so a person called "Will" never links every "will".
 */
const phraseKey = (words: string) => {
  const tidy = words.trim().replaceAll(/\s+/gu, ' ');
  return tidy.includes(' ') ? tidy.toLowerCase() : tidy;
};

/** Each name, by its lookup key, and the records it can stand for. */
const recordsByPhrase = (entries: MentionEntry[]) => {
  const byPhrase = new Map<string, PeekRef[]>();
  for (const { phrase, ref } of entries) {
    const key = phraseKey(phrase);
    if (key.length < shortestPhrase) continue;
    const refs = byPhrase.get(key) ?? [];
    if (!refs.some((known) => sameRecord(known, ref))) refs.push(ref);
    byPhrase.set(key, refs);
  }
  return byPhrase;
};

/** One pattern for sections and every name, longest name first so it wins an overlap. */
const mentionPattern = (phrases: Iterable<string>) => {
  const longestFirst = [...phrases].toSorted((a, b) => b.length - a.length);
  const names =
    longestFirst.length > 0
      ? `(?<![\\p{L}\\p{N}])(?<name>${longestFirst.map((p) => escape(p).replaceAll(' ', '\\s+')).join('|')})(?!${letterOrDigit})`
      : undefined;
  // Ignores capitals: a one-word name found in other capitals is left plain by its lookup.
  return new RegExp([`(?<section>${section})`, names].filter(Boolean).join('|'), 'giu');
};

/**
 * The text split into plain words and mentions, with the mentions that could not be placed.
 *
 * - Whole words only, and the longest name wins where names overlap.
 * - Capitals don't matter for names of two or more words; a one-word name must match exactly.
 * - A name that stands for two different records is left plain: it is ambiguous.
 * - A section belongs to the Act named just after it, or else just before it, among the `known`
 *   Acts; or else to the one Act in `cited`, the Acts the record and its matters cite. With no
 *   such Act it is left plain.
 * - A section recorded for its Act links to that section, and otherwise to the Act.
 * - Each number in "ss 27–29" or "ss 27, 28 and 30" links on its own, in the same Act.
 */
export const linkMentions = (
  text: string,
  entries: MentionEntry[],
  cited: PeekRef[] = [],
  known: KnownAct[] = [],
) => {
  const byPhrase = recordsByPhrase(entries);
  const pattern = mentionPattern(byPhrase.keys());

  const parts: TextPart[] = [];
  const unplaced: Unplaced[] = [];
  let at = 0;
  const plain = (end: number) => {
    if (end > at) parts.push(text.slice(at, end));
  };

  for (const match of text.matchAll(pattern)) {
    const words = match[0];
    const index = match.index ?? 0;
    let found: TextPart[] = [];
    if (match.groups?.['section']) {
      const placed = placeSection(text, match, cited, known);
      if (typeof placed === 'string') unplaced.push({ reason: placed, text: words });
      else found = placed;
    } else {
      const refs = byPhrase.get(phraseKey(words)) ?? [];
      if (refs.length === 1 && refs[0]) found = [{ ref: refs[0], text: words }];
      else if (refs.length > 1) unplaced.push({ reason: 'ambiguous', text: words });
    }
    if (found.length === 0) continue;
    plain(index);
    parts.push(...found);
    at =
      index +
      found.reduce(
        (length, part) => length + (typeof part === 'string' ? part : part.text).length,
        0,
      );
  }
  plain(text.length);
  return { parts, unplaced };
};
