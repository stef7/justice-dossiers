import type { CollectionSlug, SanitizedCollectionConfig, Where } from 'payload';

import { rank } from './findRank';
import type { ExcerptPart } from './findRank';
import type { Viewer } from './records';

/** One record that matched, with where it matched and how well. */
export type FindResult = {
  excerpt: ExcerptPart[];
  field: string;
  id: number;
  score: number;
  slug: CollectionSlug;
  title: string;
  type: string;
};

/** How many records of one type matched in all, for a link to that type's own list. */
export type FindTotal = { label: string; slug: CollectionSlug; total: number };

export type Found = { results: FindResult[]; totals: FindTotal[] };

/** Fewer letters than this would match almost everything. */
export const shortestSearch = 2;
/** How many matches of each type are ranked. More are reached through the type's own list. */
const perType = 50;
/** How many ranked matches are shown in all. */
const shown = 60;

/**
 * The record types a person can search: those with a list search box (Payload's own and its
 * plugins' tables have none set), in the order of the side menu.
 */
const searchable = ({ payload }: Viewer) =>
  payload.config.collections.filter(
    (collection) =>
      !collection.slug.startsWith('payload-') &&
      (collection.admin.listSearchableFields?.length ?? 0) > 0,
  );

/** The same query each list's own search box builds, so both find the same records. */
const matching = (fields: string[], text: string) =>
  ({ or: fields.map((field) => ({ [field]: { like: text } })) }) satisfies Where;

const plural = ({ labels, slug }: SanitizedCollectionConfig) =>
  typeof labels.plural === 'string' ? labels.plural : slug;
const singular = ({ labels, slug }: SanitizedCollectionConfig) =>
  typeof labels.singular === 'string' ? labels.singular : slug;

/** A field's label as its form shows it, or its name when the label isn't plain text. */
const fieldLabel = (collection: SanitizedCollectionConfig, name: string) => {
  const field = collection.flattenedFields.find((each) => each.name === name);
  const label = field && 'label' in field ? field.label : undefined;
  return typeof label === 'string' ? label : name.charAt(0).toUpperCase() + name.slice(1);
};

/** A field's text: a list of words (such as other spellings) is joined into one line. */
const textOf = (value: unknown) => {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.filter((item) => typeof item === 'string').join(' · ');
  return '';
};

/** The fields a record is searched by, title first, with their text. */
const fieldsOf = (collection: SanitizedCollectionConfig, doc: { id: number }) => {
  const values = Object.fromEntries(Object.entries(doc));
  const { listSearchableFields = [], useAsTitle } = collection.admin;
  const names = [...new Set([useAsTitle, ...listSearchableFields])].filter(
    (name): name is string => typeof name === 'string',
  );
  return names.map((name) => ({
    field: name,
    text: textOf(values[name]),
    title: name === useAsTitle,
  }));
};

const typeMatches = async (viewer: Viewer, collection: SanitizedCollectionConfig, text: string) => {
  const found = await viewer.payload.find({
    collection: collection.slug,
    depth: 0,
    limit: perType,
    overrideAccess: false,
    user: viewer.user,
    where: matching(collection.admin.listSearchableFields ?? [], text),
  });
  const results = found.docs.map((doc: { id: number }) => {
    const fields = fieldsOf(collection, doc);
    const { excerpt, field, score } = rank(fields, text);
    const title = fields.find((each) => each.title)?.text;
    return {
      excerpt,
      field: fieldLabel(collection, field),
      id: doc.id,
      score,
      slug: collection.slug,
      title: title || `#${doc.id}`,
      type: singular(collection),
    };
  });
  return {
    results,
    total: { label: plural(collection), slug: collection.slug, total: found.totalDocs },
  };
};

/**
 * Every record type's matches for some text, searched as the person looking, so nothing from a
 * case or core group they can't see turns up. The best matches come first: the words appearing
 * more often, and in the title above anywhere else.
 */
export const findEverywhere = async (viewer: Viewer, text: string) => {
  const wanted = text.trim();
  if (wanted.length < shortestSearch) return { results: [], totals: [] };
  const perTypes = await Promise.all(
    searchable(viewer).map(async (collection) => typeMatches(viewer, collection, wanted)),
  );
  const results = perTypes
    .flatMap((each) => each.results)
    .toSorted((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, shown);
  const totals = perTypes.map((each) => each.total).filter((total) => total.total > 0);
  return { results, totals };
};
