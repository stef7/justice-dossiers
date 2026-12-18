/**
 * A peek: the short card shown when someone points at a reference to a record. It holds only
 * what is chosen for each record type, and every record it mentions is itself a reference that
 * can be peeked at, so peeks open onto peeks.
 *
 * Nothing here knows about the admin screen, so a public page can show the same peeks.
 */

import type { TextPart } from './mentions';

/** The record types that can be peeked at. */
export const peekTypes = [
  'authorities',
  'bodies',
  'cases',
  'deadlines',
  'matters',
  'people',
  'provisions',
  'sources',
  'terms',
] as const;

export type PeekType = (typeof peekTypes)[number];

export const isPeekType = (value: unknown): value is PeekType =>
  typeof value === 'string' && (peekTypes as readonly string[]).includes(value);

/** A reference to a record: enough to name it and to fetch its own peek. */
export type PeekRef = { id: number; label: string; type: PeekType };

/** One line of a peek: words, or references to other records. */
export type PeekFact = { label: string; text: string } | { label: string; refs: PeekRef[] };

export type Peek = {
  /** The record itself. Its label is the peek's heading. */
  ref: PeekRef;
  /** What kind of record it is, such as "Matter". */
  kind: string;
  /** A few words under the heading, such as a matter's title or an authority's name. */
  gist?: string | undefined;
  facts: PeekFact[];
  /** A short passage of our own words about the record, such as a summary or a note. */
  excerpt?: string | undefined;
  /** The excerpt split into words and mentions of other records, when it mentions any. */
  excerptParts?: TextPart[] | undefined;
};

/** Whether a reply from the peek address is a peek, as far as the card needs to know. */
export const isPeek = (value: unknown): value is Peek =>
  typeof value === 'object' &&
  value !== null &&
  'ref' in value &&
  typeof value.ref === 'object' &&
  value.ref !== null &&
  'facts' in value &&
  Array.isArray(value.facts);
