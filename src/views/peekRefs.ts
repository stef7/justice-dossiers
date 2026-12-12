import type { Case, Matter } from '../payload-types'
import type { PeekRef } from '../peek/shape'
import { matterLabel } from './records'
import type { PartyRef } from './records'

/** References to peek at, for the records these views list. */
export const matterPeek = (matter: Pick<Matter, 'id' | 'reference' | 'title'>): PeekRef => ({
  id: matter.id,
  label: `${matterLabel(matter)} · ${matter.title}`,
  type: 'matters',
})

export const partyPeek = (party: PartyRef): PeekRef => ({
  id: party.id,
  label: party.name,
  type: party.kind === 'person' ? 'people' : 'bodies',
})

export const casePeek = (value: Pick<Case, 'id' | 'name'>): PeekRef => ({
  id: value.id,
  label: value.name,
  type: 'cases',
})
