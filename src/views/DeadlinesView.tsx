import type { AdminViewServerProps } from 'payload'

import { PeekLink } from '../peek/PeekLink'
import { daysBetween, describeDue, formatDay, melbourneDay } from './dates'
import { matterLabel, outstandingDeadlines } from './records'
import type { OutstandingDeadline, Viewer } from './records'
import { casePeek, matterPeek, partyPeek } from './peekRefs'
import { adminPath, CaseScope, pickedCase, ViewFrame, viewerOf } from './ViewFrame'

/** Deadlines due within this many days are listed as coming up. */
const soonDays = 14

/** One deadline, with links to peek at it, who acts, its matter and its case. */
const DeadlineRow = ({
  deadline,
  today,
  viewer,
}: {
  deadline: OutstandingDeadline
  today: string
  viewer: Viewer
}) => {
  const overdue = deadline.dueDay < today
  return (
    <tr>
      <td className="dossier-view__nowrap">{formatDay(deadline.dueDay)}</td>
      <td>
        <span
          className={`dossier-view__status dossier-view__status--${overdue ? 'overdue' : 'outstanding'}`}
        >
          {describeDue(deadline.dueDay, today)}
        </span>
      </td>
      <td>
        <PeekLink to={{ id: deadline.id, label: deadline.summary, type: 'deadlines' }} />
      </td>
      <td>{deadline.owedBy ? <PeekLink to={partyPeek(deadline.owedBy)} /> : null}</td>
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
      <td>{deadline.case ? <PeekLink to={casePeek(deadline.case)} /> : null}</td>
    </tr>
  )
}

const DeadlineTable = ({
  deadlines,
  today,
  viewer,
}: {
  deadlines: OutstandingDeadline[]
  today: string
  viewer: Viewer
}) => (
  <table className="dossier-view__deadlines">
    <thead>
      <tr>
        <th>Due</th>
        <th>When</th>
        <th>Deadline</th>
        <th>Who acts</th>
        <th>Matter</th>
        <th>Case</th>
      </tr>
    </thead>
    <tbody>
      {deadlines.map((deadline) => (
        <DeadlineRow deadline={deadline} key={deadline.id} today={today} viewer={viewer} />
      ))}
    </tbody>
  </table>
)

/** Every deadline not yet met, across the viewer's cases: overdue first, then coming up. */
export const DeadlinesView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const today = melbourneDay(new Date())
  const picked = await pickedCase(props, viewer)
  const deadlines = await outstandingDeadlines(viewer, picked?.id)
  const groups = [
    { heading: 'Overdue', items: deadlines.filter((d) => d.dueDay < today) },
    {
      heading: `Due in the next ${soonDays} days`,
      items: deadlines.filter((d) => d.dueDay >= today && daysBetween(today, d.dueDay) <= soonDays),
    },
    { heading: 'Later', items: deadlines.filter((d) => daysBetween(today, d.dueDay) > soonDays) },
  ]
  return (
    <ViewFrame props={props} title="Deadlines">
      <CaseScope picked={picked} />
      <p className="dossier-view__muted">
        Deadlines not yet met. Today is {formatDay(today)}, in Melbourne. A deadline is met once you
        set the source that met it.
      </p>
      {deadlines.length === 0 ? <p>Nothing outstanding.</p> : null}
      {groups
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <section key={group.heading}>
            <h2>
              {group.heading} ({group.items.length})
            </h2>
            <DeadlineTable deadlines={group.items} today={today} viewer={viewer} />
          </section>
        ))}
    </ViewFrame>
  )
}
