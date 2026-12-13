import type { AdminViewServerProps } from 'payload'

import Link from 'next/link'

import { PeekLink } from '../peek/PeekLink'
import { isPeekType } from '../peek/shape'
import { findEverywhere, shortestSearch } from './find'
import type { FindGroup } from './find'
import type { Viewer } from './records'
import { adminPath, ViewFrame, viewerOf } from './ViewFrame'

const textParam = (value: unknown) => (typeof value === 'string' ? value : '')

/** The matches of one record type, and a link to all of them in that type's own list. */
const Group = ({ group, text, viewer }: { group: FindGroup; text: string; viewer: Viewer }) => (
  <section className="dossier-view__find-group">
    <h2>
      {group.label} <span className="dossier-view__muted">{group.total}</span>
    </h2>
    <ul>
      {group.matches.map((match) => (
        <li key={match.id}>
          {isPeekType(group.slug) ? (
            <PeekLink to={{ id: match.id, label: match.title, type: group.slug }} />
          ) : (
            <Link href={adminPath(viewer, `/collections/${group.slug}/${match.id}`)}>
              {match.title}
            </Link>
          )}
        </li>
      ))}
    </ul>
    {group.total > group.matches.length ? (
      <Link
        href={adminPath(viewer, `/collections/${group.slug}?search=${encodeURIComponent(text)}`)}
      >
        All {group.total} in {group.label}
      </Link>
    ) : null}
  </section>
)

/** One search box for every record type, searched with the person's own access. */
export const FindView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const text = textParam(props.searchParams?.['q']).trim()
  const groups = await findEverywhere(viewer, text)
  return (
    <ViewFrame props={props} title="Find">
      <form className="dossier-view__filters" method="get" role="search">
        <label>
          Search every record type
          <input autoFocus defaultValue={text} name="q" type="search" />
        </label>
        <button type="submit">Find</button>
      </form>
      {text.length < shortestSearch ? (
        <p className="dossier-view__muted">
          Type at least {shortestSearch} letters. Each type is searched by the same fields as its
          own list.
        </p>
      ) : groups.length === 0 ? (
        <p>Nothing matches “{text}”.</p>
      ) : (
        groups.map((group) => <Group group={group} key={group.slug} text={text} viewer={viewer} />)
      )}
    </ViewFrame>
  )
}
