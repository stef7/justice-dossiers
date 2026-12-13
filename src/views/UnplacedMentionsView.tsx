import type { AdminViewServerProps } from 'payload'

import { unplacedMentions } from '../peek/dictionary'
import type { UnplacedReason } from '../peek/mentions'
import { PeekLink } from '../peek/PeekLink'
import { formatWhen } from './dates'
import { casePeek } from './peekRefs'
import { CaseScope, pickedCase, ViewFrame, viewerOf } from './ViewFrame'

const reasons = {
  ambiguous: 'Fits more than one record. Make one name or alias more specific.',
  'no-act': 'No Act is cited. Cite the Act on the source or its matter.',
  'several-acts': 'Several Acts are cited, so the section could be in either.',
} as const satisfies Record<UnplacedReason, string>

/**
 * Mentions in source text and summaries that could not be linked to one record, so they can be
 * sorted out by hand. The text itself is never changed.
 */
export const UnplacedMentionsView = async (props: AdminViewServerProps) => {
  const viewer = viewerOf(props)
  const picked = await pickedCase(props, viewer)
  const mentions = await unplacedMentions(viewer, picked?.id)
  return (
    <ViewFrame props={props} title="Missing links">
      <CaseScope picked={picked} />
      <p className="dossier-view__muted">
        Names and section numbers in your sources’ text and summaries are linked to their records
        automatically, so you can point at them for a preview. These could not be: each fits no
        single record. The last column says what would fix it.
      </p>
      {mentions.length === 0 ? (
        <p>Every name and section number is linked to its record.</p>
      ) : (
        <div className="dossier-view__scroll">
          <table className="dossier-view__unplaced">
            <thead>
              <tr>
                <th>When</th>
                {picked ? null : <th>Case</th>}
                <th>Source</th>
                <th>In</th>
                <th>Words</th>
                <th>Why it is not linked</th>
              </tr>
            </thead>
            <tbody>
              {mentions.map((mention, index) => (
                <tr key={index}>
                  <td className="dossier-view__nowrap">{formatWhen(mention.when)}</td>
                  {picked ? null : (
                    <td>{mention.case ? <PeekLink to={casePeek(mention.case)} /> : null}</td>
                  )}
                  <td className="dossier-view__item">
                    <PeekLink to={mention.source} />
                  </td>
                  <td>{mention.field === 'text' ? 'Text' : 'Summary'}</td>
                  <td className="dossier-view__nowrap">“{mention.text}”</td>
                  <td>{reasons[mention.reason]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ViewFrame>
  )
}
