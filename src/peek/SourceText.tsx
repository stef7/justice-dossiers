import type { Source } from '../payload-types';
import { sourceMentions } from './dictionary';
import { MentionText } from './MentionText';
import { PeekSettings } from './usePeek';
import type { Unplaced } from './mentions';
import './peek.css';

const reasons: Record<Unplaced['reason'], string> = {
  ambiguous: 'fits more than one record',
  'no-act': 'no Act is cited for this source or its matters',
  'several-acts': 'more than one Act is cited, so the section could be in either',
};

type Props = {
  data?: Partial<Source>;
  payload: Parameters<typeof sourceMentions>[0]['payload'];
  req: { user: Parameters<typeof sourceMentions>[0]['user'] };
};

/**
 * The source's text as last saved, with the people, bodies, matters, Acts and sections it
 * mentions shown as peek links, and the mentions that could not be placed listed under it.
 */
export const SourceText = async ({ data, payload, req }: Props) => {
  const text = data?.text;
  if (!text) return null;
  const { parts, unplaced } = await sourceMentions({ payload, user: req.user }, data, text);
  const { admin, api } = payload.config.routes;
  return (
    <PeekSettings endpoint={`${api}/peek`} recordBase={`${admin}/collections`}>
      <div className="field-type peek-text">
        <span className="field-label">Text, with what it mentions</span>
        <div className="peek-text__body">
          <MentionText parts={parts} />
        </div>
        {unplaced.length > 0 ? (
          <div className="peek-text__unplaced">
            Not linked:{' '}
            {unplaced.map((item, index) => (
              <span key={index}>
                {index > 0 ? '; ' : null}“{item.text}” ({reasons[item.reason]})
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </PeekSettings>
  );
};
