import { describeDue, formatDay, formatWhen, melbourneDay } from './dates';
import { sideOf } from './deadlineGroups';
import { LaneCell } from './LaneCell';
import type { LaneItem } from './LaneCell';
import type { Lane, LaneColumn, Lanes, Step } from './lanes';
import { laneColumns, periodOf } from './lanes';
import { hasEnded, matterLabel, matterName, statusLabel } from './records';
import type { TimelineEntry } from './timeline';

const monthName = new Intl.DateTimeFormat('en-AU', { month: 'short', timeZone: 'UTC' });
const monthAndYear = new Intl.DateTimeFormat('en-AU', {
  month: 'short',
  timeZone: 'UTC',
  year: 'numeric',
});

/** A column's heading: the week's day of the month, or the month's name. */
const periodHeading = (period: string, step: Step) => {
  const date = new Date(`${period}T00:00:00Z`);
  return step === 'week' ? String(date.getUTCDate()) : monthName.format(date);
};

/** What the top row names: a week's month and year, or a month's year. */
const groupOf = (period: string, step: Step) =>
  step === 'week' ? period.slice(0, 7) : period.slice(0, 4);

const groupLabel = (period: string, step: Step) =>
  step === 'week' ? monthAndYear.format(new Date(`${period}T00:00:00Z`)) : period.slice(0, 4);

type Span = { key: string; label: string; width: number };

/**
 * The top row: the month and year (or the year) wherever it changes and after every gap, so a
 * column is never read against a heading from before a stretch that was folded away. Each heading
 * spans the columns up to the next, so it has room and never runs into its neighbour.
 */
const topRow = (columns: LaneColumn[], step: Step) => {
  const spans: Span[] = [];
  let group = '';
  for (const column of columns) {
    const last = spans.at(-1);
    if (column.kind === 'gap') {
      group = '';
      if (last) last.width += 1;
      else spans.push({ key: columnKey(column), label: '', width: 1 });
    } else if (last && groupOf(column.period, step) === group) {
      last.width += 1;
    } else {
      group = groupOf(column.period, step);
      spans.push({ key: column.period, label: groupLabel(column.period, step), width: 1 });
    }
  }
  return spans;
};

/** A gap's tooltip: how many empty weeks or months it stands for. */
const gapTitle = (column: LaneColumn & { kind: 'gap' }, step: Step) =>
  `${column.count} ${step === 'week' ? 'weeks' : 'months'} with nothing, ${formatDay(column.first)} to ${formatDay(column.last)}`;

/** A column's key. */
const columnKey = (column: LaneColumn) =>
  column.kind === 'gap' ? `gap-${column.first}` : column.period;

/** One entry, as a line of a cell's card. */
// Checked as a LaneItem so each `type` stays a record type, not any string.
const itemOf = (entry: TimelineEntry, today: string) =>
  entry.kind === 'source'
    ? ({
        to: { id: entry.id, label: entry.title, type: 'sources' },
        when: formatWhen({ at: entry.at, by: entry.by, precision: entry.precision }),
      } satisfies LaneItem)
    : ({
        note: hasEnded(entry.status)
          ? statusLabel[entry.status]
          : `${describeDue(melbourneDay(entry.at), today)}, waiting on ${sideOf(entry) === 'us' ? 'you' : 'them'}`,
        to: { id: entry.id, label: entry.summary, type: 'deadlines' },
        when: `Due ${formatDay(melbourneDay(entry.at))}`,
      } satisfies LaneItem);

/** The marks in a cell: a dot for sources, a ring for each deadline, coloured by its status. */
const Marks = ({ entries }: { entries: TimelineEntry[] }) => {
  const sources = entries.filter((e) => e.kind === 'source').length;
  const deadlines = entries.filter((e) => e.kind === 'deadline');
  return (
    <>
      {sources > 0 ? (
        <span className="dossier-lanes__dot" data-many={sources > 1 ? '' : undefined}>
          {sources > 1 ? sources : ''}
        </span>
      ) : null}
      {deadlines.map((d) => (
        <span className={`dossier-lanes__ring dossier-lanes__ring--${d.status}`} key={d.id} />
      ))}
    </>
  );
};

const LaneRow = ({
  columns,
  lane,
  thisPeriod,
  today,
}: {
  columns: LaneColumn[];
  lane: Lane;
  thisPeriod: string;
  today: string;
}) => (
  <tr>
    <th
      className={`dossier-lanes__label dossier-lanes__label--d${Math.min(lane.depth, 4)}`}
      scope="row"
      title={lane.matter ? matterName(lane.matter) : 'Not in a matter'}
    >
      {lane.depth > 0 ? '↳ ' : ''}
      {lane.matter ? matterLabel(lane.matter) : 'No matter'}
    </th>
    {columns.map((column) => {
      if (column.kind === 'gap')
        return <td className="dossier-lanes__gap" key={columnKey(column)} />;
      const entries = lane.cells.get(column.period) ?? [];
      const className = column.period === thisPeriod ? 'dossier-lanes__now' : undefined;
      const [first] = entries;
      return first ? (
        <LaneCell
          className={className}
          href={`#${first.kind}-${first.id}`}
          items={entries.map((entry) => itemOf(entry, today))}
          key={column.period}
        >
          <Marks entries={entries} />
        </LaneCell>
      ) : (
        <td className={className} key={column.period} />
      );
    })}
  </tr>
);

/** Column headings: the weeks under their months, or the months under their years; a gap shows as a dotted mark. */
const LanesHead = ({
  columns,
  step,
  thisPeriod,
}: {
  columns: LaneColumn[];
  step: Step;
  thisPeriod: string;
}) => (
  <thead>
    <tr>
      <th className="dossier-lanes__label" />
      {topRow(columns, step).map((span) => (
        <th className="dossier-lanes__month" colSpan={span.width} key={span.key}>
          {span.label}
        </th>
      ))}
    </tr>
    <tr>
      <th className="dossier-lanes__label dossier-view__muted">
        {step === 'week' ? 'Week of' : 'Month'}
      </th>
      {columns.map((column) =>
        column.kind === 'gap' ? (
          <th className="dossier-lanes__gap" key={columnKey(column)} title={gapTitle(column, step)}>
            ⋯
          </th>
        ) : (
          <th
            className={column.period === thisPeriod ? 'dossier-lanes__now' : undefined}
            key={column.period}
          >
            {periodHeading(column.period, step)}
          </th>
        ),
      )}
    </tr>
  </thead>
);

/** The case at a glance: a lane for each matter, under the matter it arises from, by week or month. */
export const LanesGrid = ({ lanes, step, today }: { lanes: Lanes; step: Step; today: string }) => {
  const thisPeriod = periodOf(today, step);
  const columns = laneColumns(lanes, { keep: thisPeriod });
  return (
    <>
      <div className="dossier-lanes">
        <table>
          <LanesHead columns={columns} step={step} thisPeriod={thisPeriod} />
          <tbody>
            {lanes.lanes.map((lane) => (
              <LaneRow
                columns={columns}
                key={lane.matter?.id ?? 'none'}
                lane={lane}
                thisPeriod={thisPeriod}
                today={today}
              />
            ))}
          </tbody>
        </table>
      </div>
      <p className="dossier-view__muted">
        A dot is a source (with a number when there are several); a ring is a deadline: red overdue,
        amber outstanding, blue met, grey replaced or closed. The shaded column is now, and ⋯ stands
        for a stretch with nothing in it. Point at a cell for what is in it, and click to jump to it
        in the list below.
      </p>
    </>
  );
};
