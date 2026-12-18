import type { Case, Matter } from '../payload-types';
import type { PeekRef } from '../peek/shape';
import { matterName } from './records';
import type { PartyRef } from './records';

/** References to peek at, for the records these views list. */
export const matterPeek = (matter: Pick<Matter, 'id' | 'reference' | 'shortName' | 'title'>) =>
  ({
    id: matter.id,
    label: matterName(matter),
    type: 'matters',
  }) satisfies PeekRef;

export const partyPeek = (party: PartyRef) =>
  ({
    id: party.id,
    label: party.name,
    type: party.kind === 'person' ? 'people' : 'bodies',
  }) satisfies PeekRef;

export const casePeek = (value: Pick<Case, 'id' | 'name'>) =>
  ({
    id: value.id,
    label: value.name,
    type: 'cases',
  }) satisfies PeekRef;
