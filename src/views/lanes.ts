import { relationId } from '../db/relationId';
import { melbourneDay } from './dates';
import type { CaseMatter } from './records';
import type { TimelineEntry } from './timeline';

/** How wide each column of the lanes is. */
export type Step = 'month' | 'week';

/** The Monday of a day's week, or the first of its month, as `YYYY-MM-DD`. */
export const periodOf = (day: string, step: Step) => {
  if (step === 'month') return `${day.slice(0, 7)}-01`;
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
};

/** The period after this one. */
const nextPeriod = (period: string, step: Step) => {
  const date = new Date(`${period}T00:00:00Z`);
  if (step === 'month') date.setUTCMonth(date.getUTCMonth() + 1);
  else date.setUTCDate(date.getUTCDate() + 7);
  return date.toISOString().slice(0, 10);
};

/** Every period from the first to the last, with none missing. */
export const periodsBetween = (first: string, last: string, step: Step) => {
  const periods: string[] = [];
  for (let period = first; period <= last; period = nextPeriod(period, step)) periods.push(period);
  return periods;
};

export type Lane = {
  /** How far under its parent matter it sits: 0 for a matter that arises from none. */
  depth: number;
  matter?: CaseMatter | undefined;
  /** The lane's entries by period. */
  cells: Map<string, TimelineEntry[]>;
};

export type Lanes = { lanes: Lane[]; periods: string[] };

/**
 * Matters in tree order: each matter, then the matters that arise from it, under it. Among
 * siblings, the one with the earliest entry comes first.
 */
const treeOrder = (matters: CaseMatter[], firstDay: Map<number, string>) => {
  const ids = new Set(matters.map((m) => m.id));
  const parentOf = (m: CaseMatter) => {
    const id = relationId(m.parent);
    return typeof id === 'number' && ids.has(id) ? id : undefined;
  };
  const byStart = (a: CaseMatter, b: CaseMatter) =>
    (firstDay.get(a.id) ?? '9999').localeCompare(firstDay.get(b.id) ?? '9999');
  const ordered: { depth: number; matter: CaseMatter }[] = [];
  const visit = (parent: number | undefined, depth: number) => {
    for (const matter of matters.filter((m) => parentOf(m) === parent).toSorted(byStart)) {
      ordered.push({ depth, matter });
      visit(matter.id, depth + 1);
    }
  };
  visit(undefined, 0);
  return ordered;
};

/**
 * A case's timeline as lanes: a row for each matter, in tree order, and a column for each week or
 * month from the first dated entry to the last (or today, if later). Entries with no matter get a
 * row of their own at the end; undated entries are left out.
 */
export const buildLanes = (
  entries: TimelineEntry[],
  matters: CaseMatter[],
  { step, today }: { step: Step; today: string },
) => {
  const dated = entries.filter((entry): entry is TimelineEntry & { at: string } => !!entry.at);
  if (dated.length === 0) return { lanes: [], periods: [] };
  const days = dated.map((entry) => melbourneDay(entry.at)).toSorted();
  const last = days.at(-1) ?? today;
  const periods = periodsBetween(
    periodOf(days[0] ?? today, step),
    periodOf(last > today ? last : today, step),
    step,
  );
  const firstDay = new Map<number, string>();
  // Entries with no matter go under 0, which no record has as its id.
  const cellsOf = new Map<number, Map<string, TimelineEntry[]>>();
  for (const entry of dated) {
    const day = melbourneDay(entry.at);
    const key = entry.matter?.id ?? 0;
    if (key !== 0 && (firstDay.get(key) ?? '9999') > day) firstDay.set(key, day);
    const cells = cellsOf.get(key) ?? new Map<string, TimelineEntry[]>();
    cellsOf.set(key, cells);
    const period = periodOf(day, step);
    cells.set(period, [...(cells.get(period) ?? []), entry]);
  }
  const lanes: Lane[] = treeOrder(matters, firstDay).map(({ depth, matter }) => ({
    cells: cellsOf.get(matter.id) ?? new Map(),
    depth,
    matter,
  }));
  const loose = cellsOf.get(0);
  if (loose) lanes.push({ cells: loose, depth: 0 });
  return { lanes, periods };
};

/** A column of the lanes: one period, or a run of empty periods folded into one narrow gap. */
export type LaneColumn =
  | { kind: 'period'; period: string }
  | { count: number; first: string; kind: 'gap'; last: string };

/**
 * The lanes' columns, with each run of `minRun` or more periods that have nothing in any lane
 * folded into one gap. The period holding today is never folded away.
 */
export const laneColumns = (
  { lanes, periods }: Lanes,
  { keep, minRun = 3 }: { keep: string; minRun?: number },
) => {
  const used = (period: string) => period === keep || lanes.some((lane) => lane.cells.has(period));
  const columns: LaneColumn[] = [];
  let run: string[] = [];
  const flush = () => {
    const [first] = run;
    const last = run.at(-1);
    if (run.length >= minRun && first && last) {
      columns.push({ count: run.length, first, kind: 'gap', last });
    } else {
      columns.push(...run.map((period) => ({ kind: 'period', period }) satisfies LaneColumn));
    }
    run = [];
  };
  for (const period of periods) {
    if (used(period)) {
      flush();
      columns.push({ kind: 'period', period });
    } else run.push(period);
  }
  flush();
  return columns;
};
