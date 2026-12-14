import type { CollectionSlug } from 'payload'

import app from '../../package.json'
import { recordTypes } from './recordTypes'

/*
 * What the connector tells an assistant about each kind of record. The plugin gives one
 * description to a collection's create, find and update tools, so each says what the record is
 * and how the three tools differ.
 */

const tools =
  'find takes an id, or a where query with limit, page and sort; create makes one record; update changes one by id. Relationships are ids (numbers). Nothing can be deleted here.'

const records = {
  authorities: 'An authority: an Act, rules, a decision or another source of law, by its citation.',
  bodies:
    'A body: an agency, regulator, tribunal, publisher, charity or other organisation in a case. Names are unique: find one before creating it.',
  cases:
    'A case: the top level. Every other record belongs to one or more cases, and a person sees only the cases they are in.',
  compilations:
    'A compilation: one version of an authority, in force from a given day, when it matters which version was relied on.',
  deadlines:
    'A deadline: something owed by a date, who owes it, what set it, and what met, replaced or closed it.',
  matters:
    'A matter: one request, complaint, review or proceeding within a case, usually with one body, often with a parent matter it arises from.',
  media:
    'A stored file, such as a PDF or an email, linked from sources. New files go through attachFile or requestUpload, not create.',
  people:
    'A person named in a case, with other spellings of the name, a job title and the body they work for.',
  provisions:
    'A provision: one section of an authority, with a short reminder of what it says, so text can mention it.',
  sources:
    'A source: one email, letter, decision, release, note or other document, with when it happened, who sent it to whom, its matters and its file or text.',
  terms:
    'A term: one value in a short list that grows as needed, such as a kind of source or how far a copy can be trusted. Use an existing term where one fits.',
} as const satisfies Partial<Record<CollectionSlug, string>>

const descriptionOf = (slug: keyof typeof records) => `${records[slug]} ${tools}`

/** Read by an assistant when it connects: how the records fit together and how to work with them. */
const instructions = [
  'Case records: cases hold matters, matters hold sources (documents) and deadlines, and bodies, people, authorities and terms are shared lists the records point to.',
  'Before creating a record, find it first: names, references, citations and file hashes are unique, and a duplicate is refused.',
  'Fix a wrong record by updating it. Every save is kept as a version (see findHistory), and nothing can be deleted through this connector.',
  'Overview tools (viewUpcoming, viewTimeline, viewMissingOriginals, viewMissingLinks) answer the same questions as the app screens.',
  'To load a whole case, follow the load-case skill: it checks the case first and writes nothing without the owner agreeing to each batch.',
].join('\n')

/** Read by an assistant's app when it connects, with the name and version shown to the person. */
export const serverOptions = { instructions, serverInfo: { name: app.name, version: app.version } }

/** The record types the connector offers, each with its description. It can never delete. */
export const connectorCollections = {
  ...Object.fromEntries(
    recordTypes.map((type) => [
      type,
      {
        description: descriptionOf(type),
        enabled: { create: true, delete: false, find: true, update: true },
      },
    ]),
  ),
  // Files are found and updated here (for example, to add a case), but a new file needs its
  // bytes, which the plugin's create tool cannot carry: attachFile stores small ones.
  media: {
    description: descriptionOf('media'),
    enabled: { create: false, delete: false, find: true, update: true },
  },
}
