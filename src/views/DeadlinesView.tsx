import type { AdminViewServerProps } from 'payload'

import Link from 'next/link'

import { daysBetween, describeDue, formatDay, melbourneDay } from './dates'
import { type OutstandingDeadline, outstandingDeadlines, type Viewer } from './records'
import { adminPath, ViewFrame, viewerOf } from './ViewFrame'

/** Deadlines due within this many days are listed as coming up. */
const soonDays = 14

const owedByLabel = { body: 'The body', me: 'You' } as const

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
      {deadlines.map((deadline) => {
        const overdue = deadline.dueDay < today
        return (
          <tr key={deadline.id}>
            <td className="dossier-view__nowrap">{formatDay(deadline.dueDay)}</td>
            <td>
              <span
                className={`dossier-view__status dossier-view__status--${overdue ? 'overdue' : 'outstanding'}`}
              >
                {describeDue(deadline.dueDay, today)}
              </span>
            </td>
            <td>
              <Link href={adminPath(viewer, `/collections/deadlines/${deadline.id}`)}>
                {deadline.summary}
              </Link>
            </td>
            <td>{owedByLabel[deadline.owedBy]}</td>
            <td>
              {deadline.matter && deadline.case ? (
                <Link
                  href={adminPath(
                    viewer,
                    `/timeline?case=${deadline.case.id}&matter=${deadline.matter.id}`,
                  )}
                  title={deadline.matter.title}
                >
                  {deadline.matter.reference}
                </Link>
              ) : null}
            </td>
            <td>{deadline.case?.name}</td>
          </tr>
        )
      })}
    </tbody>
  </table>
)

/** Every deadline not yet met, across the viewer's cases: overdue first, then coming up. */
export const DeadlinesView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const today = melbourneDay(new Date())
  const deadlines = await outstandingDeadlines(viewer)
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
      <p className="dossier-view__muted">
        Deadlines not yet met, in every case you can see. Today is {formatDay(today)}, in Melbourne.
        A deadline is met once you set the source that met it.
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
