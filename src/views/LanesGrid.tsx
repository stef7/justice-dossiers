import { describeDue, formatDay, formatWhen, melbourneDay } from './dates'
import { sideOf } from './deadlineGroups'
import { LaneCell } from './LaneCell'
import type { LaneItem } from './LaneCell'
import type { Lane, LaneColumn, Lanes, Step } from './lanes'
import { laneColumns, periodOf } from './lanes'
import { hasEnded, matterLabel, matterName, statusLabel } from './records'
import type { TimelineEntry } from './timeline'

const monthName = new Intl.DateTimeFormat('en-AU', { month: 'short', timeZone: 'UTC' })

/** A column's heading: the month's name, or the week's day of the month, with the year at January. */
const periodHeading = (period: string, step: Step, index: number) => {
  const date = new Date(`${period}T00:00:00Z`)
  const month = monthName.format(date)
  if (step === 'week') return String(date.getUTCDate())
  return index === 0 || month === 'Jan' ? `${month} ${period.slice(2, 4)}` : month
}

/** The month a week column starts in, shown above the first week of each month. */
const monthAbove = (columns: LaneColumn[], index: number) => {
  const column = columns[index]
  if (column?.kind !== 'period') return ''
  const before = columns[index - 1]
  const previous = before?.kind === 'gap' ? before.last : before?.period
  const { period } = column
  return previous === undefined || previous.slice(0, 7) !== period.slice(0, 7)
    ? `${monthName.format(new Date(`${period}T00:00:00Z`))} ${period.slice(2, 4)}`
    : ''
}

/** A gap's tooltip: how many empty weeks or months it stands for. */
const gapTitle = (column: LaneColumn & { kind: 'gap' }, step: Step) =>
  `${column.count} ${step === 'week' ? 'weeks' : 'months'} with nothing, ${formatDay(column.first)} to ${formatDay(column.last)}`

/** A column's key. */
const columnKey = (column: LaneColumn) =>
  column.kind === 'gap' ? `gap-${column.first}` : column.period

/** One entry, as a line of a cell's card. */
// Typed so each `type` stays a record type, not any string.
const itemOf = (entry: TimelineEntry, today: string): LaneItem =>
  entry.kind === 'source'
    ? {
        to: { id: entry.id, label: entry.title, type: 'sources' },
        when: formatWhen({ at: entry.at, by: entry.by, precision: entry.precision }),
      }
    : {
        note: hasEnded(entry.status)
          ? statusLabel[entry.status]
          : `${describeDue(melbourneDay(entry.at), today)}, waiting on ${sideOf(entry) === 'us' ? 'you' : 'them'}`,
        to: { id: entry.id, label: entry.summary, type: 'deadlines' },
        when: `Due ${formatDay(melbourneDay(entry.at))}`,
      }

/** The marks in a cell: a dot for sources, a ring for each deadline, coloured by its status. */
const Marks = ({ entries }: { entries: TimelineEntry[] }) => {
  const sources = entries.filter((e) => e.kind === 'source').length
  const deadlines = entries.filter((e) => e.kind === 'deadline')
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
  )
}

const LaneRow = ({
  columns,
  lane,
  thisPeriod,
  today,
}: {
  columns: LaneColumn[]
  lane: Lane
  thisPeriod: string
  today: string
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
        return <td className="dossier-lanes__gap" key={columnKey(column)} />
      const entries = lane.cells.get(column.period) ?? []
      const className = column.period === thisPeriod ? 'dossier-lanes__now' : undefined
      const [first] = entries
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
      )
    })}
  </tr>
)

/** Column headings: the weeks under their months, or the months; a gap shows as a dotted mark. */
const LanesHead = ({
  columns,
  step,
  thisPeriod,
}: {
  columns: LaneColumn[]
  step: Step
  thisPeriod: string
}) => (
  <thead>
    {step === 'week' ? (
      <tr>
        <th className="dossier-lanes__label" />
        {columns.map((column, index) => (
          <th className="dossier-lanes__month" key={columnKey(column)}>
            {monthAbove(columns, index)}
          </th>
        ))}
      </tr>
    ) : null}
    <tr>
      <th className="dossier-lanes__label dossier-view__muted">
        {step === 'week' ? 'Week of' : 'Month'}
      </th>
      {columns.map((column, index) =>
        column.kind === 'gap' ? (
          <th className="dossier-lanes__gap" key={columnKey(column)} title={gapTitle(column, step)}>
            ⋯
          </th>
        ) : (
          <th
            className={column.period === thisPeriod ? 'dossier-lanes__now' : undefined}
            key={column.period}
          >
            {periodHeading(column.period, step, index)}
          </th>
        ),
      )}
    </tr>
  </thead>
)

/** The case at a glance: a lane for each matter, under the matter it arises from, by week or month. */
export const LanesGrid = ({ lanes, step, today }: { lanes: Lanes; step: Step; today: string }) => {
  const thisPeriod = periodOf(today, step)
  const columns = laneColumns(lanes, { keep: thisPeriod })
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
  )
}
