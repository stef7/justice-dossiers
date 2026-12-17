import type { AdminViewServerProps } from 'payload';

import Link from 'next/link';

import { channels } from '../collections/sourceOptions';
import { formatWhen } from './dates';
import { matterLabel, missingOriginals, sourcesWithOriginals } from './records';
import type { MissingOriginal, Viewer } from './records';
import { PeekLink } from '../peek/PeekLink';
import { casePeek, matterPeek } from './peekRefs';
import { adminPath, CaseScope, pickedCase, ViewFrame, viewerOf } from './ViewFrame';

/** How far along the uploading is, as a sentence and a bar. */
const Progress = ({ missing, total }: { missing: number; total: number }) => {
  const stored = total - missing;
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
  );
};

/** One source still missing its original: when, case (with no case picked), matter, the source, a link to add the file. */
const MissingRow = ({
  allCases,
  source,
  viewer,
}: {
  allCases: boolean;
  source: MissingOriginal;
  viewer: Viewer;
}) => (
  <tr>
    <td className="dossier-view__nowrap">{formatWhen(source.when)}</td>
    {allCases ? <td>{source.case ? <PeekLink to={casePeek(source.case)} /> : null}</td> : null}
    <td className="dossier-view__matter">
      {source.matter && source.case ? (
        <PeekLink
          href={adminPath(viewer, `/timeline?case=${source.case.id}&matter=${source.matter.id}`)}
          to={matterPeek(source.matter)}
        >
          {matterLabel(source.matter)}
        </PeekLink>
      ) : null}
    </td>
    <td className="dossier-view__item">
      <PeekLink to={{ id: source.id, label: source.title, type: 'sources' }} />
    </td>
    <td className="dossier-view__nowrap">
      {source.channel ? channels[source.channel].label : null}
    </td>
    <td>
      <Link
        className="dossier-view__action"
        href={adminPath(viewer, `/collections/sources/${source.id}`)}
      >
        Add file
      </Link>
    </td>
  </tr>
);

/**
 * Every source whose original is not stored yet: a to-do list of files to upload, and a measure
 * of how much is still missing.
 */
export const MissingOriginalsView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props);
  const picked = await pickedCase(props, viewer);
  const [sources, total] = await Promise.all([
    missingOriginals(viewer, picked?.id),
    sourcesWithOriginals(viewer, picked?.id),
  ]);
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
          <div className="dossier-view__scroll">
            <table className="dossier-view__missing">
              <thead>
                <tr>
                  <th>When</th>
                  {picked ? null : <th>Case</th>}
                  <th>Matter</th>
                  <th>Source</th>
                  <th>Channel</th>
                  <th>
                    <span className="dossier-view__visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <MissingRow allCases={!picked} key={source.id} source={source} viewer={viewer} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ViewFrame>
  );
};
