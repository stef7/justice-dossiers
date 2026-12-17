import type { PayloadRequest } from 'payload';

import { z } from 'zod';

import { channels } from '../collections/sourceOptions';
import { unplacedMentions } from '../peek/dictionary';
import { unplacedReasons } from '../peek/mentions';
import { melbourneDay } from '../views/dates';
import { sideHeading, sideOf, soonDays, urgencyOf } from '../views/deadlineGroups';
import type { Side, Urgency } from '../views/deadlineGroups';
import {
  matterName,
  missingOriginals,
  outstandingDeadlines,
  sourcesWithOriginals,
  visibleCases,
} from '../views/records';
import type { CaseRef, MatterRef, Viewer } from '../views/records';
import { caseTimeline } from '../views/timeline';

/*
 * Read-only tools that answer what the overview screens show, worked out by the same code the
 * screens use, as the key's owner sees it. Where a screen follows the case picked in "Filter by
 * case", these take a case id instead.
 */

const caseInput = z
  .number()
  .int()
  .optional()
  .describe('Only this case, by id. Leave it out for every case you can see.');

const caseOnly = z.object({ case: caseInput });

const timelineInput = z.object({
  case: z.number().int().describe('The case, by id.'),
  matter: z.number().int().optional().describe('Only this matter in the case, by id.'),
});

const viewerOf = (req: PayloadRequest) =>
  ({ payload: req.payload, user: req.user }) satisfies Viewer;

/** A case asked for that the viewer cannot see, or that does not exist. */
class UnknownCase extends Error {}

/** The case asked for, checked against the cases the viewer can see. */
const scopeOf = async (viewer: Viewer, id: number | undefined) => {
  if (id === undefined) return;
  const found = (await visibleCases(viewer)).find((c) => c.id === id);
  if (!found) throw new UnknownCase(`No case ${id} that you can see.`);
  return found;
};

const caseOut = (ref: CaseRef | undefined) => (ref ? { id: ref.id, name: ref.name } : undefined);
const matterOut = (ref: MatterRef | undefined) =>
  ref ? { id: ref.id, name: matterName(ref) } : undefined;

const columns = ['overdue', 'soon', 'later'] as const satisfies Urgency[];
const columnHeadings = {
  later: 'Later',
  overdue: 'Overdue',
  soon: `Next ${soonDays} days`,
} as const satisfies Record<Urgency, string>;

/** The Upcoming board: deadlines not yet met, by whose move it is and how soon each falls due. */
export const viewUpcoming = async (
  { case: caseId }: z.infer<typeof caseOnly>,
  req: PayloadRequest,
) => {
  const viewer = viewerOf(req);
  const scope = await scopeOf(viewer, caseId);
  const today = melbourneDay(new Date());
  const deadlines = await outstandingDeadlines(viewer, scope?.id);
  const board = (['us', 'them'] as const satisfies Side[]).map((side) => ({
    columns: columns.map((urgency) => {
      const items = deadlines.filter(
        (d) => sideOf(d) === side && urgencyOf(d.dueDay, today) === urgency,
      );
      return {
        count: items.length,
        deadlines: items.map((d) => ({
          case: caseOut(d.case),
          due: d.dueDay,
          id: d.id,
          matter: matterOut(d.matter),
          owedBy: d.owedBy,
          summary: d.summary,
        })),
        heading: columnHeadings[urgency],
      };
    }),
    heading: sideHeading[side],
  }));
  return {
    case: caseOut(scope),
    rule: 'A deadline owed by a person in the case waits on you; one owed by a body waits on them. It is met once a source that met it is set.',
    rows: board,
    today,
  };
};

/** Sources with no stored original, oldest first, and how many are stored. */
export const viewMissingOriginals = async (
  { case: caseId }: z.infer<typeof caseOnly>,
  req: PayloadRequest,
) => {
  const viewer = viewerOf(req);
  const scope = await scopeOf(viewer, caseId);
  const [sources, total] = await Promise.all([
    missingOriginals(viewer, scope?.id),
    sourcesWithOriginals(viewer, scope?.id),
  ]);
  return {
    case: caseOut(scope),
    missing: sources.map((source) => ({
      case: caseOut(source.case),
      channel: source.channel ? channels[source.channel].label : undefined,
      id: source.id,
      matter: matterOut(source.matter),
      title: source.title,
      when: source.when,
    })),
    note: 'Calls and meetings are left out, as many have only notes. A recording attached to one counts as its original.',
    stored: total - sources.length,
    total,
  };
};

/** Names and section numbers in sources' text and summaries that fit no single record. */
export const viewMissingLinks = async (
  { case: caseId }: z.infer<typeof caseOnly>,
  req: PayloadRequest,
) => {
  const viewer = viewerOf(req);
  const scope = await scopeOf(viewer, caseId);
  const mentions = await unplacedMentions(viewer, scope?.id);
  return {
    case: caseOut(scope),
    mentions: mentions.map((mention) => ({
      case: caseOut(mention.case),
      field: mention.field,
      fix: unplacedReasons[mention.reason],
      source: { id: mention.source.id, title: mention.source.label },
      words: mention.text,
      when: mention.when,
    })),
  };
};

/** One case's sources, and its deadlines on the day they fall due, in date order. */
export const viewTimeline = async (
  { case: caseId, matter }: z.infer<typeof timelineInput>,
  req: PayloadRequest,
) => {
  const viewer = viewerOf(req);
  const scope = await scopeOf(viewer, caseId);
  const today = melbourneDay(new Date());
  const entries = await caseTimeline(viewer, { caseId, matterId: matter, today });
  return {
    case: caseOut(scope),
    entries: entries.map(({ matter: ref, ...entry }) => ({ ...entry, matter: matterOut(ref) })),
    today,
  };
};

const readOnly = {
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
  readOnlyHint: true,
} as const;

/** A connector tool from a schema and a function that answers with JSON. */
const viewTool = <Shape extends z.ZodRawShape, Result>(
  name: string,
  description: string,
  parameters: z.ZodObject<Shape>,
  run: (args: z.infer<z.ZodObject<Shape>>, req: PayloadRequest) => Promise<Result>,
) => ({
  name,
  annotations: readOnly,
  description,
  handler: async (args: Record<string, unknown>, req: PayloadRequest) => {
    try {
      const result = await run(parameters.parse(args), req);
      return { content: [{ type: 'text' as const, text: JSON.stringify(result) }] };
    } catch (error) {
      if (!(error instanceof UnknownCase)) throw error;
      return { content: [{ type: 'text' as const, text: error.message }], isError: true };
    }
  },
  parameters: parameters.shape,
});

export const viewTools = [
  viewTool(
    'viewUpcoming',
    `What the Upcoming screen shows: every deadline not yet met, in rows for whose move it is (you or them) and columns for how soon it falls due (overdue, next ${soonDays} days, later). Days are Melbourne days.`,
    caseOnly,
    viewUpcoming,
  ),
  viewTool(
    'viewMissingOriginals',
    'What the Missing originals screen shows: every source whose original document is not stored yet, oldest first, and how many originals are stored.',
    caseOnly,
    viewMissingOriginals,
  ),
  viewTool(
    'viewMissingLinks',
    'What the Missing links screen shows: names and section numbers in sources’ text and summaries that could not be linked to one record, each with what would fix it.',
    caseOnly,
    viewMissingLinks,
  ),
  viewTool(
    'viewTimeline',
    'What the Timeline screen shows: one case’s sources, and its deadlines on the day they fall due, in date order, optionally for one matter.',
    timelineInput,
    viewTimeline,
  ),
];
