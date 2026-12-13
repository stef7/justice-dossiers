import type { AdminViewServerProps } from 'payload'

import { PeekLink } from '../peek/PeekLink'
import { describeDue, formatDay, melbourneDay } from './dates'
import { groupDeadlines, soonDays, urgencyOf } from './deadlineGroups'
import type { DeadlineGroup, Side, Urgency } from './deadlineGroups'
import { matterLabel, outstandingDeadlines } from './records'
import type { OutstandingDeadline, Viewer } from './records'
import { casePeek, matterPeek, partyPeek } from './peekRefs'
import { adminPath, CaseScope, pickedCase, ViewFrame, viewerOf } from './ViewFrame'

/** Which columns a table shows: who acts only for theirs, the case only across cases. */
type Columns = { case: boolean; owedBy: boolean }

/** Overdue in red, due soon in amber, later in grey. */
const urgencyClass: Record<Urgency, string> = {
  later: 'later',
  overdue: 'overdue',
  soon: 'outstanding',
}

const sideHeading: Record<Side, string> = { them: 'Waiting on them', us: 'Waiting on you' }

const urgencyHeading = (side: Side, urgency: Urgency): string => {
  if (urgency === 'soon') return `Due in the next ${soonDays} days`
  if (urgency === 'later') return 'Later'
  return side === 'us' ? 'Overdue' : 'Overdue: they missed these, so chase or close them'
}

/** One deadline, with links to peek at it, who acts, its matter and its case. */
const DeadlineRow = ({
  columns,
  deadline,
  today,
  viewer,
}: {
  columns: Columns
  deadline: OutstandingDeadline
  today: string
  viewer: Viewer
}) => (
  <tr>
    <td>
      <div className="dossier-view__nowrap">{formatDay(deadline.dueDay)}</div>
      <span
        className={`dossier-view__status dossier-view__status--${urgencyClass[urgencyOf(deadline.dueDay, today)]}`}
      >
        {describeDue(deadline.dueDay, today)}
      </span>
    </td>
    <td>
      <PeekLink to={{ id: deadline.id, label: deadline.summary, type: 'deadlines' }} />
    </td>
    {columns.owedBy ? (
      <td>{deadline.owedBy ? <PeekLink to={partyPeek(deadline.owedBy)} /> : null}</td>
    ) : null}
    <td>
      {deadline.matter && deadline.case ? (
        <PeekLink
          href={adminPath(
            viewer,
            `/timeline?case=${deadline.case.id}&matter=${deadline.matter.id}`,
          )}
          to={matterPeek(deadline.matter)}
        >
          {matterLabel(deadline.matter)}
        </PeekLink>
      ) : null}
    </td>
    {columns.case ? (
      <td>{deadline.case ? <PeekLink to={casePeek(deadline.case)} /> : null}</td>
    ) : null}
  </tr>
)

const DeadlineTable = ({
  columns,
  deadlines,
  today,
  viewer,
}: {
  columns: Columns
  deadlines: OutstandingDeadline[]
  today: string
  viewer: Viewer
}) => (
  <table className="dossier-view__deadlines">
    <thead>
      <tr>
        <th className="dossier-view__col-due">Due</th>
        <th>Deadline</th>
        {columns.owedBy ? <th className="dossier-view__col-party">Who acts</th> : null}
        <th className="dossier-view__col-matter">Matter</th>
        {columns.case ? <th className="dossier-view__col-case">Case</th> : null}
      </tr>
    </thead>
    <tbody>
      {deadlines.map((deadline) => (
        <DeadlineRow
          columns={columns}
          deadline={deadline}
          key={deadline.id}
          today={today}
          viewer={viewer}
        />
      ))}
    </tbody>
  </table>
)

/** One group's heading and table. Theirs that are overdue fold away, as they only need chasing. */
const Group = ({
  allCases,
  group,
  today,
  viewer,
}: {
  allCases: boolean
  group: DeadlineGroup
  today: string
  viewer: Viewer
}) => {
  const heading = `${urgencyHeading(group.side, group.urgency)} (${group.items.length})`
  const table = (
    <DeadlineTable
      columns={{ case: allCases, owedBy: group.side === 'them' }}
      deadlines={group.items}
      today={today}
      viewer={viewer}
    />
  )
  return group.side === 'them' && group.urgency === 'overdue' ? (
    <details className="dossier-view__group">
      <summary>
        <h3>{heading}</h3>
      </summary>
      {table}
    </details>
  ) : (
    <section className="dossier-view__group">
      <h3>{heading}</h3>
      {table}
    </section>
  )
}

/** How many wait on each side, and how many of those are overdue, at a glance. */
const Summary = ({ groups }: { groups: DeadlineGroup[] }) => (
  <div className="dossier-view__tally">
    {(['us', 'them'] as const).map((side) => {
      const mine = groups.filter((g) => g.side === side)
      const count = (urgency?: Urgency) =>
        mine
          .filter((g) => urgency === undefined || g.urgency === urgency)
          .reduce((sum, g) => sum + g.items.length, 0)
      return (
        <a className={`dossier-view__tally-${side}`} href={`#${side}`} key={side}>
          <strong>{count()}</strong> {sideHeading[side].toLowerCase()}
          <span className="dossier-view__muted">
            {count('overdue')} overdue · {count('soon')} due in {soonDays} days
          </span>
        </a>
      )
    })}
  </div>
)

/**
 * Every deadline not yet met, in the picked case or every case: what waits on you first, then
 * what waits on them, each by how soon it falls due.
 */
export const DeadlinesView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const today = melbourneDay(new Date())
  const picked = await pickedCase(props, viewer)
  const groups = groupDeadlines(await outstandingDeadlines(viewer, picked?.id), today)
  return (
    <ViewFrame props={props} title="Deadlines">
      <CaseScope picked={picked} />
      {groups.length === 0 ? <p>Nothing outstanding.</p> : <Summary groups={groups} />}
      {(['us', 'them'] as const).map((side) => {
        const mine = groups.filter((g) => g.side === side)
        return mine.length === 0 ? null : (
          <section id={side} key={side}>
            <h2>{sideHeading[side]}</h2>
            {mine.map((group) => (
              <Group
                allCases={!picked}
                group={group}
                key={group.urgency}
                today={today}
                viewer={viewer}
              />
            ))}
          </section>
        )
      })}
      <p className="dossier-view__muted">
        Today is {formatDay(today)}, in Melbourne. A deadline owed by a person in the case waits on
        you; one owed by a body waits on them. It is met once you set the source that met it.
      </p>
    </ViewFrame>
  )
}
