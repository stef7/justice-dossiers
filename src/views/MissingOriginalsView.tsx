import type { AdminViewServerProps } from 'payload'

import Link from 'next/link'

import { formatDate } from './dates'
import { missingOriginals } from './records'
import { adminPath, ViewFrame, viewerOf } from './ViewFrame'

/**
 * Every source whose original is not stored yet: a to-do list of files to upload, and a measure
 * of how much is still missing.
 */
export const MissingOriginalsView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const sources = await missingOriginals(viewer)
  return (
    <ViewFrame props={props} title="Missing originals">
      <p className="dossier-view__muted">
        Sources whose original document is not stored yet, in every case you can see, oldest first.
        Calls and meetings are left out, as they have no document. Open a source and upload its file
        to take it off this list.
      </p>
      {sources.length === 0 ? (
        <p>Every source has its original.</p>
      ) : (
        <>
          <h2>Still to upload ({sources.length})</h2>
          <table className="dossier-view__missing">
            <thead>
              <tr>
                <th>When</th>
                <th>Source</th>
                <th>Channel</th>
                <th>Matter</th>
                <th>Case</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((source) => (
                <tr key={source.id}>
                  <td className="dossier-view__nowrap">{formatDate(source.occurredAt)}</td>
                  <td>
                    <Link href={adminPath(viewer, `/collections/sources/${source.id}`)}>
                      {source.title}
                    </Link>
                  </td>
                  <td>{source.channel}</td>
                  <td>
                    {source.matter && source.case ? (
                      <Link
                        href={adminPath(
                          viewer,
                          `/timeline?case=${source.case.id}&matter=${source.matter.id}`,
                        )}
                        title={source.matter.title}
                      >
                        {source.matter.reference}
                      </Link>
                    ) : null}
                  </td>
                  <td>{source.case?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </ViewFrame>
  )
}
