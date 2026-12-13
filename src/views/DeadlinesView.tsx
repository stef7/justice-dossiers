import type { AdminViewServerProps } from 'payload'

import { PeekLink } from '../peek/PeekLink'
import { describeDue, formatDay, melbourneDay } from './dates'
import { sideHeading, sideOf, soonDays, urgencyOf } from './deadlineGroups'
import type { Side, Urgency } from './deadlineGroups'
import { matterLabel, outstandingDeadlines } from './records'
import type { OutstandingDeadline, Viewer } from './records'
import { casePeek, matterPeek, partyPeek } from './peekRefs'
import { adminPath, CaseScope, pickedCase, ViewFrame, viewerOf } from './ViewFrame'

/** The board's columns, most urgent first, and its rows, yours first. */
const columns: { heading: string; urgency: Urgency }[] = [
  { heading: 'Overdue', urgency: 'overdue' },
  { heading: `Next ${soonDays} days`, urgency: 'soon' },
  { heading: 'Later', urgency: 'later' },
]
const sides: Side[] = ['us', 'them']

/** A cell shows this many cards, and folds the rest away. */
const shown = 6

/** Overdue in red, due soon in amber, later in grey. */
const urgencyClass: Record<Urgency, string> = {
  later: 'later',
  overdue: 'overdue',
  soon: 'outstanding',
}

/** One deadline as a card: when, what, who acts (theirs only), its matter and its case. */
const Card = ({
  allCases,
  deadline,
  today,
  viewer,
}: {
  allCases: boolean
  deadline: OutstandingDeadline
  today: string
  viewer: Viewer
}) => (
  <li className={`dossier-view__card dossier-view__card--${sideOf(deadline)}`}>
    <div className="dossier-view__card-when">
      <span
        className={`dossier-view__status dossier-view__status--${urgencyClass[urgencyOf(deadline.dueDay, today)]}`}
      >
        {describeDue(deadline.dueDay, today)}
      </span>{' '}
      <span className="dossier-view__muted">{formatDay(deadline.dueDay)}</span>
    </div>
    <PeekLink to={{ id: deadline.id, label: deadline.summary, type: 'deadlines' }} />
    <div className="dossier-view__card-meta">
      {sideOf(deadline) === 'them' && deadline.owedBy ? (
        <PeekLink to={partyPeek(deadline.owedBy)} />
      ) : null}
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
      {allCases && deadline.case ? <PeekLink to={casePeek(deadline.case)} /> : null}
    </div>
  </li>
)

/** One cell of the board: its cards, with any past the first few folded away. */
const Cell = ({
  allCases,
  items,
  today,
  viewer,
}: {
  allCases: boolean
  items: OutstandingDeadline[]
  today: string
  viewer: Viewer
}) => {
  const card = (deadline: OutstandingDeadline) => (
    <Card allCases={allCases} deadline={deadline} key={deadline.id} today={today} viewer={viewer} />
  )
  return (
    <div className="dossier-view__cell">
      {items.length === 0 ? <p className="dossier-view__muted">None</p> : null}
      <ul>{items.slice(0, shown).map((deadline) => card(deadline))}</ul>
      {items.length > shown ? (
        <details>
          <summary>{items.length - shown} more</summary>
          <ul>{items.slice(shown).map((deadline) => card(deadline))}</ul>
        </details>
      ) : null}
    </div>
  )
}

/**
 * Every deadline not yet met, in the picked case or every case, as a board: a column for how soon
 * each falls due, and a row for whose move it is, yours first.
 */
export const DeadlinesView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const today = melbourneDay(new Date())
  const picked = await pickedCase(props, viewer)
  const deadlines = await outstandingDeadlines(viewer, picked?.id)
  const items = (side: Side, urgency: Urgency) =>
    deadlines.filter((d) => sideOf(d) === side && urgencyOf(d.dueDay, today) === urgency)
  return (
    <ViewFrame props={props} title="What’s due">
      <CaseScope picked={picked} />
      {deadlines.length === 0 ? (
        <p>Nothing outstanding.</p>
      ) : (
        <div className="dossier-view__board">
          <div />
          {columns.map((column) => (
            <h2 className="dossier-view__board-head" key={column.urgency}>
              {column.heading}
            </h2>
          ))}
          {sides.map((side) => [
            <h2 className={`dossier-view__board-side dossier-view__board-side--${side}`} key={side}>
              {sideHeading[side]}{' '}
              <span className="dossier-view__muted">
                ({deadlines.filter((d) => sideOf(d) === side).length})
              </span>
            </h2>,
            ...columns.map((column) => (
              <Cell
                allCases={!picked}
                items={items(side, column.urgency)}
                key={`${side}-${column.urgency}`}
                today={today}
                viewer={viewer}
              />
            )),
          ])}
        </div>
      )}
      <p className="dossier-view__muted">
        Today is {formatDay(today)}, in Melbourne. A deadline owed by a person in the case waits on
        you; one owed by a body waits on them. It is met once you set the source that met it.
      </p>
    </ViewFrame>
  )
}
