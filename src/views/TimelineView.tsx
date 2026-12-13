import type { AdminViewServerProps } from 'payload'

import { Fragment } from 'react'

import { PeekLink } from '../peek/PeekLink'

import { describeDue, formatDate, formatDay, formatWhen, melbourneDay } from './dates'
import { sideHeading, sideOf } from './deadlineGroups'
import { caseMatters, matterLabel, matterName, visibleCases } from './records'
import type { MatterRef, Viewer } from './records'
import { buildLanes } from './lanes'
import type { Lanes, Step } from './lanes'
import { LanesGrid } from './LanesGrid'
import { caseTimeline } from './timeline'
import type { TimelineEntry } from './timeline'
import { channels, directions } from '../collections/sourceOptions'
import { matterPeek, partyPeek } from './peekRefs'
import { adminPath, ViewFrame, viewerOf } from './ViewFrame'

/** A positive whole number from the query string, if it is one. */
const idParam = (value: string | string[] | undefined): number | undefined => {
  const id = Number(Array.isArray(value) ? value[0] : value)
  return Number.isInteger(id) && id > 0 ? id : undefined
}

const EntryRow = ({ entry, today }: { entry: TimelineEntry; today: string }) =>
  entry.kind === 'source' ? (
    <tr id={`source-${entry.id}`}>
      <td className="dossier-view__nowrap">
        {formatWhen({ at: entry.at, by: entry.by, precision: entry.precision })}
      </td>
      <td>
        <PeekLink to={{ id: entry.id, label: entry.title, type: 'sources' }} />
        <div className="dossier-view__muted">
          {directions[entry.direction]} {entry.channel ? channels[entry.channel].phrase : null}
        </div>
      </td>
      <td title={entry.matter?.title}>
        {entry.matter ? (
          <PeekLink to={matterPeek(entry.matter)}>{matterLabel(entry.matter)}</PeekLink>
        ) : null}
      </td>
    </tr>
  ) : (
    <tr id={`deadline-${entry.id}`}>
      <td className="dossier-view__nowrap">{formatDate(entry.at)}</td>
      <td>
        Due: <PeekLink to={{ id: entry.id, label: entry.summary, type: 'deadlines' }} />
        <div className="dossier-view__muted">
          <span className={`dossier-view__status dossier-view__status--${entry.status}`}>
            {entry.status === 'met' ? 'met' : describeDue(melbourneDay(entry.at), today)}
          </span>{' '}
          {entry.status === 'met' ? null : sideHeading[sideOf(entry)].toLowerCase()}
          {entry.owedBy ? (
            <>
              {entry.status === 'met' ? '' : ': '}
              <PeekLink to={partyPeek(entry.owedBy)} />
              {entry.status === 'met' ? ' acted' : null}
            </>
          ) : null}
        </div>
      </td>
      <td title={entry.matter?.title}>
        {entry.matter ? (
          <PeekLink to={matterPeek(entry.matter)}>{matterLabel(entry.matter)}</PeekLink>
        ) : null}
      </td>
    </tr>
  )

/** Pick the case, and optionally one matter, to show. */
const TimelineFilters = ({
  cases,
  current,
  matter,
  matters,
  step,
  viewer,
}: {
  cases: Awaited<ReturnType<typeof visibleCases>>
  current: number
  matter: number | undefined
  matters: Awaited<ReturnType<typeof caseMatters>>
  step: Step
  viewer: Viewer
}) => (
  <form action={adminPath(viewer, '/timeline')} className="dossier-view__filters" method="get">
    <label>
      Case
      <select defaultValue={current} name="case">
        {cases.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
    <label>
      Matter
      <select defaultValue={matter ?? ''} name="matter">
        <option value="">All matters</option>
        {matters.map((m) => (
          <option key={m.id} value={m.id}>
            {matterName(m)}
          </option>
        ))}
      </select>
    </label>
    <label>
      At a glance, by
      <select defaultValue={step} name="by">
        <option value="week">Week</option>
        <option value="month">Month</option>
      </select>
    </label>
    <button type="submit">Show</button>
  </form>
)

/** The entries in date order, with a row marking today. */
const TimelineTable = ({ entries, today }: { entries: TimelineEntry[]; today: string }) => {
  // Where today falls: before the first entry dated after it. Undated entries come last.
  const todayAt = entries.findIndex((entry) => !entry.at || melbourneDay(entry.at) > today)
  return (
    <table className="dossier-view__timeline">
      <thead>
        <tr>
          <th>When</th>
          <th>What</th>
          <th>Matter</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry, index) => (
          <Fragment key={`${entry.kind}-${entry.id}`}>
            {index === todayAt ? <TodayRow today={today} /> : null}
            <EntryRow entry={entry} today={today} />
          </Fragment>
        ))}
        {todayAt === -1 ? <TodayRow today={today} /> : null}
      </tbody>
    </table>
  )
}

/** One case's sources and deadlines in date order, optionally for one matter only. */
export const TimelineView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const today = melbourneDay(new Date())
  const query = props.searchParams ?? {}
  const cases = await visibleCases(viewer)
  // The case asked for, else the one picked in the admin screen's case selector, else the first.
  const wanted = [
    idParam(query['case']),
    idParam(props.initPageResult.cookies.get('payload-tenant')),
  ]
  const current =
    wanted.map((id) => cases.find((c) => c.id === id)).find(Boolean) ?? cases[0] ?? undefined

  if (!current) {
    return (
      <ViewFrame props={props} title="Timeline">
        <p>There are no cases you can see yet.</p>
      </ViewFrame>
    )
  }

  const matters = await caseMatters(viewer, current.id)
  const matter = matters.find((m) => m.id === idParam(query['matter']))
  const entries = await caseTimeline(viewer, { caseId: current.id, matterId: matter?.id, today })
  const step: Step = query['by'] === 'month' ? 'month' : 'week'
  const lanes = buildLanes(entries, matter ? matters.filter((m) => m.id === matter.id) : matters, {
    step,
    today,
  })

  return (
    <ViewFrame props={props} title="Timeline">
      <TimelineFilters
        current={current.id}
        matter={matter?.id}
        matters={matters}
        cases={cases}
        step={step}
        viewer={viewer}
      />
      <p className="dossier-view__muted">
        Sources by when they were sent, received or made; deadlines on the day they fall due. Times
        are Melbourne time. <a href="#today">Jump to today</a>
      </p>
      <TimelineBody entries={entries} lanes={lanes} matter={matter} step={step} today={today} />
    </ViewFrame>
  )
}

/** The lanes at a glance, then every entry in date order. */
const TimelineBody = ({
  entries,
  lanes,
  matter,
  step,
  today,
}: {
  entries: TimelineEntry[]
  lanes: Lanes
  matter: MatterRef | undefined
  step: Step
  today: string
}) =>
  entries.length === 0 ? (
    <p>Nothing recorded {matter ? 'in this matter' : 'in this case'} yet.</p>
  ) : (
    <>
      <h2>At a glance</h2>
      <LanesGrid lanes={lanes} step={step} today={today} />
      <h2>In date order</h2>
      <TimelineTable entries={entries} today={today} />
    </>
  )

const TodayRow = ({ today }: { today: string }) => (
  <tr className="dossier-view__today" id="today">
    <td colSpan={3}>Today, {formatDay(today)}</td>
  </tr>
)
