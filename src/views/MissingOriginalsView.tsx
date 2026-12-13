import type { AdminViewServerProps } from 'payload'

import Link from 'next/link'

import { channels } from '../collections/sourceOptions'
import { formatWhen } from './dates'
import { matterLabel, missingOriginals, sourcesWithOriginals } from './records'
import type { MissingOriginal, Viewer } from './records'
import { PeekLink } from '../peek/PeekLink'
import { casePeek, matterPeek } from './peekRefs'
import { adminPath, CaseScope, pickedCase, ViewFrame, viewerOf } from './ViewFrame'

/** How far along the uploading is, as a sentence and a bar. */
const Progress = ({ missing, total }: { missing: number; total: number }) => {
  const stored = total - missing
  return (
    <div className="dossier-view__progress">
      <p>
        <strong>
          {stored} of {total}
        </strong>{' '}
        originals stored. {missing} to go.
      </p>
      <progress max={total} value={stored}>
        {stored} of {total}
      </progress>
    </div>
  )
}

/** One source still missing its original, with a link to add the file. */
const MissingRow = ({ source, viewer }: { source: MissingOriginal; viewer: Viewer }) => (
  <tr>
    <td className="dossier-view__nowrap">{formatWhen(source.when)}</td>
    <td>
      <PeekLink to={{ id: source.id, label: source.title, type: 'sources' }} />
      {source.matter && source.case ? (
        <div className="dossier-view__muted">
          <PeekLink
            href={adminPath(viewer, `/timeline?case=${source.case.id}&matter=${source.matter.id}`)}
            to={matterPeek(source.matter)}
          >
            {matterLabel(source.matter)}
          </PeekLink>{' '}
          {source.matter.title}
        </div>
      ) : null}
    </td>
    <td>{source.channel ? channels[source.channel].label : null}</td>
    <td>{source.case ? <PeekLink to={casePeek(source.case)} /> : null}</td>
    <td>
      <Link
        className="dossier-view__action"
        href={adminPath(viewer, `/collections/sources/${source.id}`)}
      >
        Add file
      </Link>
    </td>
  </tr>
)

/**
 * Every source whose original is not stored yet: a to-do list of files to upload, and a measure
 * of how much is still missing.
 */
export const MissingOriginalsView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const picked = await pickedCase(props, viewer)
  const [sources, total] = await Promise.all([
    missingOriginals(viewer, picked?.id),
    sourcesWithOriginals(viewer, picked?.id),
  ])
  return (
    <ViewFrame props={props} title="Missing originals">
      <CaseScope picked={picked} />
      <p className="dossier-view__muted">
        Sources with no stored original, oldest first. Calls and meetings aren’t listed, as many
        have only notes. A recording you attach to one counts as its original.
      </p>
      {sources.length === 0 ? (
        <p>{total ? `All ${total} originals are stored.` : 'No sources yet.'}</p>
      ) : (
        <>
          <Progress missing={sources.length} total={total} />
          <table className="dossier-view__missing">
            <thead>
              <tr>
                <th>When</th>
                <th>Source</th>
                <th>Channel</th>
                <th>Case</th>
                <th>
                  <span className="dossier-view__visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sources.map((source) => (
                <MissingRow key={source.id} source={source} viewer={viewer} />
              ))}
            </tbody>
          </table>
        </>
      )}
    </ViewFrame>
  )
}
