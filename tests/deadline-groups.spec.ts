import { describe, expect, it } from 'vitest'

import { groupDeadlines, sideOf, urgencyOf } from '@/views/deadlineGroups'
import type { OutstandingDeadline } from '@/views/records'

const deadline = (id: number, dueDay: string, kind: 'body' | 'person'): OutstandingDeadline => ({
  dueDay,
  id,
  owedBy: { id, kind, name: kind === 'body' ? 'A body' : 'A person' },
  summary: `Deadline ${id}`,
})

describe('deadline groups', () => {
  it('counts a deadline owed by a person in the case as ours, and one owed by a body as theirs', () => {
    expect(sideOf(deadline(1, '2020-01-01', 'person'))).toBe('us')
    expect(sideOf(deadline(2, '2020-01-01', 'body'))).toBe('them')
  })

  it('says how urgent a due day is', () => {
    expect(urgencyOf('2020-01-31', '2020-02-01')).toBe('overdue')
    expect(urgencyOf('2020-02-01', '2020-02-01')).toBe('soon')
    expect(urgencyOf('2020-02-15', '2020-02-01')).toBe('soon')
    expect(urgencyOf('2020-02-16', '2020-02-01')).toBe('later')
  })

  it('puts what waits on us first, then what waits on them, with their missed ones last', () => {
    const groups = groupDeadlines(
      [
        deadline(1, '2020-01-10', 'body'),
        deadline(2, '2020-01-20', 'person'),
        deadline(3, '2020-02-05', 'body'),
        deadline(4, '2020-02-05', 'person'),
        deadline(5, '2020-06-01', 'person'),
      ],
      '2020-02-01',
    )
    expect(groups.map((g) => [g.side, g.urgency, g.items.map((d) => d.id)])).toStrictEqual([
      ['us', 'overdue', [2]],
      ['us', 'soon', [4]],
      ['us', 'later', [5]],
      ['them', 'soon', [3]],
      ['them', 'overdue', [1]],
    ])
  })
})
