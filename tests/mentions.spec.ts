import { describe, expect, it } from 'vitest'

import { linkMentions } from '@/peek/mentions'
import type { MentionEntry } from '@/peek/mentions'
import type { PeekRef } from '@/peek/shape'

const person: PeekRef = { id: 1, label: 'Alex Example', type: 'people' }
const office: PeekRef = { id: 2, label: 'Example Information Office', type: 'bodies' }
const matter: PeekRef = { id: 3, label: 'REQ-0001 · A request', type: 'matters' }
const act: PeekRef = { id: 4, label: 'Freedom of Information Act 1982', type: 'authorities' }
const otherAct: PeekRef = { id: 5, label: 'Privacy Act 1988', type: 'authorities' }

const entries: MentionEntry[] = [
  { phrase: 'Alex Example', ref: person },
  { phrase: 'Example', ref: person },
  { phrase: 'Example Information Office', ref: office },
  { phrase: 'EIO', ref: office },
  { phrase: 'REQ-0001', ref: matter },
]

describe('mentions of records in text', () => {
  it('links whole names and references, longest first, and keeps every word as written', () => {
    const text = 'Alex Example of the Example Information Office (EIO) decided REQ-0001.'
    const { parts } = linkMentions(text, entries)
    expect(parts).toStrictEqual([
      { ref: person, text: 'Alex Example' },
      ' of the ',
      { ref: office, text: 'Example Information Office' },
      ' (',
      { ref: office, text: 'EIO' },
      ') decided ',
      { ref: matter, text: 'REQ-0001' },
      '.',
    ])
    expect(parts.map((part) => (typeof part === 'string' ? part : part.text)).join('')).toBe(text)
  })

  it('leaves parts of longer words alone', () => {
    const { parts } = linkMentions('Examples and EIOs and REQ-00012', entries)
    expect(parts).toStrictEqual(['Examples and EIOs and REQ-00012'])
  })

  it('matches a name across a line break', () => {
    const { parts } = linkMentions('from Alex\nExample today', entries)
    expect(parts[1]).toStrictEqual({ ref: person, text: 'Alex\nExample' })
  })

  it('leaves a name that fits two records plain, and lists it', () => {
    const twin: PeekRef = { id: 9, label: 'Sam Example', type: 'people' }
    const { parts, unplaced } = linkMentions('Ms Example replied.', [
      ...entries,
      { phrase: 'Example', ref: twin },
    ])
    expect(parts).toStrictEqual(['Ms Example replied.'])
    expect(unplaced).toStrictEqual([{ reason: 'ambiguous', text: 'Example' }])
  })

  it('skips names too short to be safe', () => {
    const { parts } = linkMentions('an AB note', [{ phrase: 'AB', ref: office }])
    expect(parts).toStrictEqual(['an AB note'])
  })

  it('links a section to the one Act the record cites, with its pinpoint', () => {
    const { parts } = linkMentions('refused under s 47F and section 24AB(6)(b).', [], [act])
    expect(parts).toStrictEqual([
      'refused under ',
      { ref: { ...act, label: 'Freedom of Information Act 1982, s 47F' }, text: 's 47F' },
      ' and ',
      {
        ref: { ...act, label: 'Freedom of Information Act 1982, s 24AB(6)(b)' },
        text: 'section 24AB(6)(b)',
      },
      '.',
    ])
  })

  it('leaves a section plain when no Act, or more than one, is cited', () => {
    expect(linkMentions('under s 47F', []).unplaced).toStrictEqual([
      { reason: 'no-act', text: 's 47F' },
    ])
    expect(linkMentions('under s 47F', [], [act, otherAct]).unplaced).toStrictEqual([
      { reason: 'several-acts', text: 's 47F' },
    ])
  })
})
