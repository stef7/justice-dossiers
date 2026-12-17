import type { AdminViewServerProps } from 'payload';

import Link from 'next/link';

import { PeekLink } from '../peek/PeekLink';
import { isPeekType } from '../peek/shape';
import { findEverywhere, shortestSearch } from './find';
import type { FindResult, FindTotal } from './find';
import type { ExcerptPart } from './findRank';
import type { Viewer } from './records';
import { adminPath, ViewFrame, viewerOf } from './ViewFrame';

const textParam = (value: unknown) => (typeof value === 'string' ? value : '');

/** The record, as a peek link where the type has peeks. */
const RecordLink = ({ result, viewer }: { result: FindResult; viewer: Viewer }) =>
  isPeekType(result.slug) ? (
    <PeekLink to={{ id: result.id, label: result.title, type: result.slug }} />
  ) : (
    <Link href={adminPath(viewer, `/collections/${result.slug}/${result.id}`)}>{result.title}</Link>
  );

/** A stretch of the record's text with the searched-for words highlighted. */
const Excerpt = ({ parts }: { parts: ExcerptPart[] }) => (
  <>
    {parts.map((part, index) =>
      part.marked ? <mark key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>,
    )}
  </>
);

/** How many of each type matched, each a link to all of them in that type's own list. */
const Totals = ({
  text,
  totals,
  viewer,
}: {
  text: string;
  totals: FindTotal[];
  viewer: Viewer;
}) => (
  <p className="dossier-view__muted">
    Matches:{' '}
    {totals.map((total, index) => (
      <span key={total.slug}>
        {index > 0 ? ' · ' : null}
        <Link
          href={adminPath(viewer, `/collections/${total.slug}?search=${encodeURIComponent(text)}`)}
        >
          {total.total} {total.label}
        </Link>
      </span>
    ))}
  </p>
);

const Results = ({ results, viewer }: { results: FindResult[]; viewer: Viewer }) => (
  <table className="dossier-view__find">
    <thead>
      <tr>
        <th>Record</th>
        <th>Type</th>
        <th>Found in</th>
        <th>Excerpt</th>
      </tr>
    </thead>
    <tbody>
      {results.map((result) => (
        <tr key={`${result.slug}-${result.id}`}>
          <td>
            <RecordLink result={result} viewer={viewer} />
          </td>
          <td className="dossier-view__nowrap">{result.type}</td>
          <td className="dossier-view__nowrap">{result.field}</td>
          <td>
            <Excerpt parts={result.excerpt} />
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

/** One search box for every record type, searched with the person's own access, best first. */
export const FindView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props);
  const text = textParam(props.searchParams?.['q']).trim();
  const { results, totals } = await findEverywhere(viewer, text);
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
          Type at least {shortestSearch} letters. A record matches when one of its fields holds
          every word. Best matches come first: words found more often, and in the title.
        </p>
      ) : results.length === 0 ? (
        <p>Nothing matches “{text}”.</p>
      ) : (
        <>
          <Totals text={text} totals={totals} viewer={viewer} />
          <Results results={results} viewer={viewer} />
        </>
      )}
    </ViewFrame>
  );
};
