import { describe, expect, it } from 'vitest'

import { buildLanes, periodOf, periodsBetween } from '@/views/lanes'
import type { CaseMatter } from '@/views/records'
import type { TimelineEntry } from '@/views/timeline'

const matter = (id: number, title: string, parent?: number): CaseMatter => ({
  id,
  parent: parent ?? null,
  reference: null,
  title,
})

const source = (id: number, at: string, of?: CaseMatter): TimelineEntry => ({
  at,
  by: null,
  channel: 'email',
  direction: 'sent',
  id,
  kind: 'source',
  matter: of,
  precision: 'day',
  title: `Source ${id}`,
})

describe('timeline lanes', () => {
  it('puts a day in its week (from Monday) or its month', () => {
    expect(periodOf('2020-01-01', 'week')).toBe('2019-12-30')
    expect(periodOf('2020-01-05', 'week')).toBe('2019-12-30')
    expect(periodOf('2020-01-06', 'week')).toBe('2020-01-06')
    expect(periodOf('2020-01-31', 'month')).toBe('2020-01-01')
  })

  it('lists every period between two, with none missing', () => {
    expect(periodsBetween('2019-12-01', '2020-02-01', 'month')).toStrictEqual([
      '2019-12-01',
      '2020-01-01',
      '2020-02-01',
    ])
    expect(periodsBetween('2019-12-30', '2020-01-13', 'week')).toHaveLength(3)
  })

  it('gives each matter a lane, with matters that arise from it under it', () => {
    const request = matter(1, 'Request')
    const review = matter(2, 'Review', 1)
    const background = matter(3, 'Background')
    const { lanes, periods } = buildLanes(
      [
        source(1, '2020-03-02T01:00:00Z', background),
        source(2, '2020-01-15T01:00:00Z', request),
        source(3, '2020-02-10T01:00:00Z', review),
        source(4, '2020-02-11T01:00:00Z', review),
        source(5, '2020-02-12T01:00:00Z'),
      ],
      [background, review, request],
      { step: 'month', today: '2020-04-01' },
    )
    expect(periods).toStrictEqual(['2020-01-01', '2020-02-01', '2020-03-01', '2020-04-01'])
    expect(lanes.map((l) => [l.matter?.title ?? 'none', l.depth])).toStrictEqual([
      ['Request', 0],
      ['Review', 1],
      ['Background', 0],
      ['none', 0],
    ])
    expect(lanes[1]?.cells.get('2020-02-01')?.map((e) => e.id)).toStrictEqual([3, 4])
  })
})
