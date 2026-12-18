import { describe, expect, it } from 'vitest';

import { buildLanes, laneColumns, periodOf, periodsBetween } from '@/views/lanes';
import type { CaseMatter } from '@/views/records';
import type { TimelineEntry } from '@/views/timeline';

const matter = (id: number, title: string, parent?: number) =>
  ({
    id,
    parent: parent ?? null,
    reference: null,
    title,
  }) satisfies CaseMatter;

const source = (id: number, at: string, of?: CaseMatter) =>
  ({
    at,
    by: null,
    channel: 'email',
    direction: 'sent',
    id,
    kind: 'source',
    matter: of,
    precision: 'day',
    title: `Source ${id}`,
  }) satisfies TimelineEntry;

describe('timeline lanes', () => {
  it('puts a day in its week (from Monday) or its month', () => {
    expect(periodOf('2020-01-01', 'week')).toBe('2019-12-30');
    expect(periodOf('2020-01-05', 'week')).toBe('2019-12-30');
    expect(periodOf('2020-01-06', 'week')).toBe('2020-01-06');
    expect(periodOf('2020-01-31', 'month')).toBe('2020-01-01');
  });

  it('lists every period between two, with none missing', () => {
    expect(periodsBetween('2019-12-01', '2020-02-01', 'month')).toStrictEqual([
      '2019-12-01',
      '2020-01-01',
      '2020-02-01',
    ]);
    expect(periodsBetween('2019-12-30', '2020-01-13', 'week')).toHaveLength(3);
  });

  it('gives each matter a lane, with matters that arise from it under it', () => {
    const request = matter(1, 'Request');
    const review = matter(2, 'Review', 1);
    const background = matter(3, 'Background');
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
    );
    expect(periods).toStrictEqual(['2020-01-01', '2020-02-01', '2020-03-01', '2020-04-01']);
    expect(lanes.map((l) => [l.matter?.title ?? 'none', l.depth])).toStrictEqual([
      ['Request', 0],
      ['Review', 1],
      ['Background', 0],
      ['none', 0],
    ]);
    expect(lanes[1]?.cells.get('2020-02-01')?.map((e) => e.id)).toStrictEqual([3, 4]);
  });
});

const entryAt = (id: number, at: string) =>
  ({ at, id, kind: 'source', matter: { id: 1 } }) as unknown as TimelineEntry;

describe('laneColumns', () => {
  const matters = [{ id: 1, title: 'A' }] as unknown as CaseMatter[];

  it('folds a run of empty weeks into one gap, but keeps short runs and today', () => {
    const lanes = buildLanes(
      [
        entryAt(1, '2026-01-05T01:00:00Z'),
        entryAt(2, '2026-01-12T01:00:00Z'),
        entryAt(3, '2026-03-02T01:00:00Z'),
      ],
      matters,
      { step: 'week', today: '2026-03-16' },
    );
    const columns = laneColumns(lanes, { keep: '2026-03-16' });
    expect(columns).toStrictEqual([
      { kind: 'period', period: '2026-01-05' },
      { kind: 'period', period: '2026-01-12' },
      { count: 6, first: '2026-01-19', kind: 'gap', last: '2026-02-23' },
      { kind: 'period', period: '2026-03-02' },
      { kind: 'period', period: '2026-03-09' },
      { kind: 'period', period: '2026-03-16' },
    ]);
  });
});
