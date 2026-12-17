import type { AdminViewServerProps } from 'payload';

import { PeekLink } from '../peek/PeekLink';
import { describeDue, formatDay, melbourneDay } from './dates';
import { sideHeading, sideOf, soonDays, urgencyOf } from './deadlineGroups';
import type { Side, Urgency } from './deadlineGroups';
import { matterLabel, outstandingDeadlines } from './records';
import type { OutstandingDeadline, Viewer } from './records';
import { casePeek, matterPeek, partyPeek } from './peekRefs';
import { adminPath, CaseScope, pickedCase, ViewFrame, viewerOf } from './ViewFrame';

/** The board's columns, most urgent first, and its rows, yours first. */
const columns = [
  { heading: 'Overdue', urgency: 'overdue' },
  { heading: `Next ${soonDays} days`, urgency: 'soon' },
  { heading: 'Later', urgency: 'later' },
] as const satisfies { heading: string; urgency: Urgency }[];
const sides = ['us', 'them'] as const satisfies Side[];

/** A cell shows this many cards, and folds the rest away. */
const shown = 6;

/** Overdue in red, due soon in amber, later in grey. */
const urgencyClass = {
  later: 'later',
  overdue: 'overdue',
  soon: 'outstanding',
} as const satisfies Record<Urgency, string>;

/** One deadline as a card: when, its case (with none picked) and matter, what, and who acts (theirs only). */
const Card = ({
  allCases,
  deadline,
  today,
  viewer,
}: {
  allCases: boolean;
  deadline: OutstandingDeadline;
  today: string;
  viewer: Viewer;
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
    <div className="dossier-view__card-meta">
      {allCases && deadline.case ? <PeekLink to={casePeek(deadline.case)} /> : null}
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
    </div>
    <PeekLink to={{ id: deadline.id, label: deadline.summary, type: 'deadlines' }} />
    {sideOf(deadline) === 'them' && deadline.owedBy ? (
      <div className="dossier-view__card-meta">
        Waiting on <PeekLink to={partyPeek(deadline.owedBy)} />
      </div>
    ) : null}
  </li>
);

/** One cell of the board: its cards, with any past the first few folded away. */
const Cell = ({
  allCases,
  heading,
  items,
  today,
  viewer,
}: {
  allCases: boolean;
  heading: string;
  items: OutstandingDeadline[];
  today: string;
  viewer: Viewer;
}) => {
  const card = (deadline: OutstandingDeadline) => (
    <Card allCases={allCases} deadline={deadline} key={deadline.id} today={today} viewer={viewer} />
  );
  return (
    <div className="dossier-view__cell">
      <h3 className="dossier-view__cell-head">
        {heading} <span className="dossier-view__muted">({items.length})</span>
      </h3>
      {items.length === 0 ? <p className="dossier-view__muted">None</p> : null}
      <ul>{items.slice(0, shown).map((deadline) => card(deadline))}</ul>
      {items.length > shown ? (
        <details>
          <summary>{items.length - shown} more</summary>
          <ul>{items.slice(shown).map((deadline) => card(deadline))}</ul>
        </details>
      ) : null}
    </div>
  );
};

/**
 * Every deadline not yet met, in the picked case or every case, as a board: a column for how soon
 * each falls due, and a row for whose move it is, yours first.
 */
export const DeadlinesView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props);
  const today = melbourneDay(new Date());
  const picked = await pickedCase(props, viewer);
  const deadlines = await outstandingDeadlines(viewer, picked?.id);
  const items = (side: Side, urgency: Urgency) =>
    deadlines.filter((d) => sideOf(d) === side && urgencyOf(d.dueDay, today) === urgency);
  return (
    <ViewFrame props={props} title="Upcoming">
      <CaseScope picked={picked} />
      {deadlines.length === 0 ? (
        <p>Nothing outstanding.</p>
      ) : (
        <div className="dossier-view__board">
          <div className="dossier-view__board-corner" />
          {columns.map((column) => (
            <h2 className="dossier-view__board-head" key={column.urgency}>
              {column.heading}{' '}
              <span className="dossier-view__muted">
                ({deadlines.filter((d) => urgencyOf(d.dueDay, today) === column.urgency).length})
              </span>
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
                heading={column.heading}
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
  );
};
