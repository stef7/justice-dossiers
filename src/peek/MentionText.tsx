import type { TextPart } from './mentions';
import { PeekLink } from './PeekLink';

/** Text with the records it mentions shown as peek links. Every word stays as written. */
export const MentionText = ({ parts }: { parts: TextPart[] }) => (
  <>
    {parts.map((part, index) =>
      typeof part === 'string' ? (
        part
      ) : (
        <PeekLink key={index} to={part.ref}>
          {part.text}
        </PeekLink>
      ),
    )}
  </>
);
