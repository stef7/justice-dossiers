/** One stretch of an excerpt: plain words, or a searched-for word to highlight. */
export type ExcerptPart = { marked: boolean; text: string };

/** A record's searchable text, field by field, as the list search box sees it. */
export type FieldText = { field: string; title: boolean; text: string };

/** How well a record matches, and the part of it to show. */
export type Ranked = { excerpt: ExcerptPart[]; field: string; score: number };

const around = 70;
const titleWeight = 5;
const phraseInTitle = 10;
const titleStartsWithPhrase = 5;

/** The separate words searched for, as the list search box splits them. */
export const searchWords = (text: string) => [
  ...new Set(
    text
      .toLowerCase()
      .split(/\s+/u)
      .filter((word) => word.length > 0),
  ),
];

const occurrences = (haystack: string, needle: string) => {
  let count = 0;
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + 1)) {
    count += 1;
  }
  return count;
};

const escaped = (word: string) => word.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** How often a word appears on its own, not inside a longer word ("time", not "Times"). */
const wholeWords = (haystack: string, word: string) =>
  haystack.match(new RegExp(`(?<![\\p{L}\\p{N}])${escaped(word)}(?![\\p{L}\\p{N}])`, 'gu'))
    ?.length ?? 0;

/**
 * How often the words appear in a field: a whole word counts twice as much as part of a longer
 * one, and the title counts more than the body.
 */
const fieldScore = (field: FieldText, words: string[]) => {
  const lower = field.text.toLowerCase();
  const hits = words.reduce(
    (sum, word) => sum + occurrences(lower, word) + wholeWords(lower, word),
    0,
  );
  return field.title ? hits * titleWeight : hits;
};

/** Extra weight when the whole phrase is in the title, more again when the title starts with it. */
const titleBonus = (fields: FieldText[], phrase: string) => {
  const title = fields.find((field) => field.title)?.text.toLowerCase() ?? '';
  if (!phrase || !title.includes(phrase)) return 0;
  return phraseInTitle + (title.startsWith(phrase) ? titleStartsWithPhrase : 0);
};

/** The words found in a stretch of text, split out so they can be highlighted. */
export const markWords = (text: string, words: string[]) => {
  const pattern = words.map((word) => escaped(word)).join('|');
  if (!pattern) return [{ marked: false, text }];
  const wanted = new Set(words);
  return text
    .split(new RegExp(`(${pattern})`, 'iu'))
    .filter((part) => part.length > 0)
    .map((part) => ({ marked: wanted.has(part.toLowerCase()), text: part }));
};

/** A short stretch of text around the first word found, with its words highlighted. */
export const excerptOf = (text: string, words: string[]) => {
  const lower = text.toLowerCase();
  const first = Math.min(
    ...words.map((word) => lower.indexOf(word)).filter((at) => at !== -1),
    text.length,
  );
  const start = first === text.length ? 0 : Math.max(0, first - around);
  const end = Math.min(text.length, start + around * 2 + (words[0]?.length ?? 0));
  const middle = text.slice(start, end).replaceAll(/\s+/gu, ' ').trim();
  return markWords(`${start > 0 ? '…' : ''}${middle}${end < text.length ? '…' : ''}`, words);
};

/**
 * How well a record matches the words, and an excerpt from the field that matched best: a field
 * other than the title when one matches, since the title is shown anyway.
 */
export const rank = (fields: FieldText[], searched: string) => {
  const words = searchWords(searched);
  const scored = fields.map((field) => ({ field, score: fieldScore(field, words) }));
  const score =
    scored.reduce((sum, item) => sum + item.score, 0) +
    titleBonus(fields, searched.trim().toLowerCase());
  const best =
    scored
      .filter((item) => !item.field.title && item.score > 0)
      .toSorted((a, b) => b.score - a.score)[0] ??
    scored.find((item) => item.score > 0) ??
    scored[0];
  return {
    excerpt: best ? excerptOf(best.field.text, words) : [],
    field: best?.field.field ?? '',
    score,
  };
};
