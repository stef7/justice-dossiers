import type { Where } from 'payload';

import type { Source } from '../payload-types';
import { asViewer, deadlineStatus, matterRef, owedByPopulate, partyRef } from './records';
import type { DeadlineStatus, MatterRef, PartyRef, Viewer } from './records';

export type TimelineEntry =
  | {
      at: null | string;
      by: null | string;
      channel: Source['channel'];
      direction: Source['direction'];
      id: number;
      kind: 'source';
      precision: Source['datePrecision'];
      matter?: MatterRef | undefined;
      title: string;
    }
  | {
      at: string;
      id: number;
      kind: 'deadline';
      matter?: MatterRef | undefined;
      owedBy?: PartyRef | undefined;
      status: DeadlineStatus;
      summary: string;
    };

const matterPopulate = { matters: { reference: true, shortName: true, title: true } } as const;

/** A case's sources, as timeline entries. */
const sourceEntries = async (viewer: Viewer, where: Where, matterId?: number) => {
  const sources = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'sources',
    pagination: false,
    populate: matterPopulate,
    select: {
      channel: true,
      datePrecision: true,
      direction: true,
      matter: true,
      occurredAt: true,
      occurredBy: true,
      title: true,
    },
    where,
  });
  return sources.docs.map(
    (doc) =>
      ({
        at: doc.occurredAt ?? null,
        by: doc.occurredBy ?? null,
        channel: doc.channel,
        direction: doc.direction,
        id: doc.id,
        kind: 'source',
        precision: doc.datePrecision,
        matter: matterRef(doc.matter, matterId),
        title: doc.title,
      }) satisfies TimelineEntry,
  );
};

/** A case's deadlines, as timeline entries on the day they fall due. */
const deadlineEntries = async (viewer: Viewer, where: Where, today: string, matterId?: number) => {
  const deadlines = await viewer.payload.find({
    ...asViewer(viewer),
    collection: 'deadlines',
    pagination: false,
    populate: { ...matterPopulate, ...owedByPopulate },
    select: {
      closedAs: true,
      dueOn: true,
      matter: true,
      metBy: true,
      owedBy: true,
      replacedBy: true,
      summary: true,
    },
    where,
  });
  return deadlines.docs.map(
    (doc) =>
      ({
        at: doc.dueOn,
        id: doc.id,
        kind: 'deadline',
        matter: matterRef(doc.matter, matterId),
        owedBy: partyRef(doc.owedBy),
        status: deadlineStatus(doc, today),
        summary: doc.summary,
      }) satisfies TimelineEntry,
  );
};

/**
 * Oldest first, with unknown dates last. On the same moment, what happened comes before
 * what fell due.
 */
const byTime = (a: TimelineEntry, b: TimelineEntry) =>
  (time(a.at) === time(b.at) ? 0 : time(a.at) - time(b.at)) ||
  Number(a.kind === 'deadline') - Number(b.kind === 'deadline');

/**
 * One case's sources, and its deadlines on the day they fall due, in date order. With a matter,
 * only that matter's. Nothing is returned for a case the viewer cannot see.
 */
export const caseTimeline = async (
  viewer: Viewer,
  { caseId, matterId, today }: { caseId: number; matterId?: number | undefined; today: string },
) => {
  const where: Where = {
    and: [
      { case: { equals: caseId } },
      ...(matterId === undefined ? [] : ([{ matter: { equals: matterId } }] as Where[])),
    ],
  };
  const [sources, deadlines] = await Promise.all([
    sourceEntries(viewer, where, matterId),
    deadlineEntries(viewer, where, today, matterId),
  ]);
  return [...sources, ...deadlines].toSorted(byTime);
};

/** A moment to sort by: an unknown one sorts after every known one. */
const time = (at: null | string) => (at ? Date.parse(at) : Number.POSITIVE_INFINITY);
