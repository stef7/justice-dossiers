import type { AdminViewServerProps } from 'payload'

import Link from 'next/link'

import type { Source } from '../payload-types'
import { formatWhen } from './dates'
import { matterLabel, missingOriginals, sourcesWithOriginals } from './records'
import { adminPath, ViewFrame, viewerOf } from './ViewFrame'

const channelLabel: Record<NonNullable<Source['channel']>, string> = {
  email: 'Email',
  'in-person': 'In person',
  message: 'Message',
  phone: 'Phone',
  portal: 'Portal',
  post: 'Post',
  publication: 'Publication',
  'right-to-know': 'Right to Know',
  'web-form': 'Web form',
}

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

/**
 * Every source whose original is not stored yet: a to-do list of files to upload, and a measure
 * of how much is still missing.
 */
export const MissingOriginalsView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const [sources, total] = await Promise.all([
    missingOriginals(viewer),
    sourcesWithOriginals(viewer),
  ])
  return (
    <ViewFrame props={props} title="Missing originals">
      <p className="dossier-view__muted">
        Sources in your cases with no stored original, oldest first. Calls and meetings aren't
        listed, as many have only notes. A recording you attach to one counts as its original.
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
              {sources.map((source) => {
                const sourcePath = adminPath(viewer, `/collections/sources/${source.id}`)
                return (
                  <tr key={source.id}>
                    <td className="dossier-view__nowrap">{formatWhen(source.when)}</td>
                    <td>
                      <Link href={sourcePath}>{source.title}</Link>
                      {source.matter && source.case ? (
                        <div className="dossier-view__muted">
                          <Link
                            href={adminPath(
                              viewer,
                              `/timeline?case=${source.case.id}&matter=${source.matter.id}`,
                            )}
                          >
                            {matterLabel(source.matter)}
                          </Link>{' '}
                          {source.matter.title}
                        </div>
                      ) : null}
                    </td>
                    <td>{source.channel ? channelLabel[source.channel] : null}</td>
                    <td>{source.case?.name}</td>
                    <td>
                      <Link className="dossier-view__action" href={sourcePath}>
                        Add file
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </>
      )}
    </ViewFrame>
  )
}
