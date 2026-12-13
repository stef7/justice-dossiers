import { describeDue, formatDay, formatWhen, melbourneDay } from './dates'
import { sideOf } from './deadlineGroups'
import type { Lane, Lanes, Step } from './lanes'
import { periodOf } from './lanes'
import { matterLabel, matterName } from './records'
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
const monthAbove = (periods: string[], index: number) => {
  const period = periods[index] ?? ''
  const before = periods[index - 1]
  return before === undefined || before.slice(0, 7) !== period.slice(0, 7)
    ? `${monthName.format(new Date(`${period}T00:00:00Z`))} ${period.slice(2, 4)}`
    : ''
}

/** One line of a cell's tooltip. */
const describe = (entry: TimelineEntry, today: string) =>
  entry.kind === 'source'
    ? `${formatWhen({ at: entry.at, by: entry.by, precision: entry.precision })}: ${entry.title}`
    : `${formatDay(melbourneDay(entry.at))}: due, ${entry.summary} (${
        entry.status === 'met'
          ? 'met'
          : `${describeDue(melbourneDay(entry.at), today)}, ${sideOf(entry) === 'us' ? 'you' : 'them'}`
      })`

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
  lane,
  periods,
  thisPeriod,
  today,
}: {
  lane: Lane
  periods: string[]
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
    {periods.map((period) => {
      const entries = lane.cells.get(period) ?? []
      return (
        <td
          className={period === thisPeriod ? 'dossier-lanes__now' : undefined}
          key={period}
          title={entries.map((e) => describe(e, today)).join('\n') || undefined}
        >
          {entries.length > 0 ? (
            <a href={`#${entries[0]?.kind}-${entries[0]?.id}`}>
              <Marks entries={entries} />
            </a>
          ) : null}
        </td>
      )
    })}
  </tr>
)

/** Column headings: the weeks under their months, or the months. */
const LanesHead = ({
  periods,
  step,
  thisPeriod,
}: {
  periods: string[]
  step: Step
  thisPeriod: string
}) => (
  <thead>
    {step === 'week' ? (
      <tr>
        <th />
        {periods.map((period, index) => (
          <th className="dossier-lanes__month" key={period}>
            {monthAbove(periods, index)}
          </th>
        ))}
      </tr>
    ) : null}
    <tr>
      <th className="dossier-view__muted">{step === 'week' ? 'Week of' : 'Month'}</th>
      {periods.map((period, index) => (
        <th className={period === thisPeriod ? 'dossier-lanes__now' : undefined} key={period}>
          {periodHeading(period, step, index)}
        </th>
      ))}
    </tr>
  </thead>
)

/** The case at a glance: a lane for each matter, under the matter it arises from, by week or month. */
export const LanesGrid = ({
  lanes: { lanes, periods },
  step,
  today,
}: {
  lanes: Lanes
  step: Step
  today: string
}) => {
  const thisPeriod = periodOf(today, step)
  return (
    <div className="dossier-lanes">
      <table>
        <LanesHead periods={periods} step={step} thisPeriod={thisPeriod} />
        <tbody>
          {lanes.map((lane) => (
            <LaneRow
              key={lane.matter?.id ?? 'none'}
              lane={lane}
              periods={periods}
              thisPeriod={thisPeriod}
              today={today}
            />
          ))}
        </tbody>
      </table>
      <p className="dossier-view__muted">
        A dot is a source (with a number when there are several); a ring is a deadline: red overdue,
        amber outstanding, green met. The outlined column is now. Hover over a cell for what is in
        it, and click to jump to it in the list below.
      </p>
    </div>
  )
}
