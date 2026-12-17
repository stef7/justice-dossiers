import { describe, expect, it } from 'vitest';

import {
  daysBetween,
  describeDue,
  formatDate,
  formatDateTime,
  formatWhen,
  melbourneDay,
} from '@/views/dates';

describe('dates on the deadline and timeline screens', () => {
  it('reads a moment as the day it falls on in Melbourne', () => {
    // 1 pm UTC on 29 Jan is already midnight on 30 Jan in Melbourne (daylight time).
    expect(melbourneDay('2020-01-29T13:00:00.000Z')).toBe('2020-01-30');
    expect(melbourneDay('2020-01-29T12:59:00.000Z')).toBe('2020-01-29');
    // In winter Melbourne is 10 hours ahead, not 11.
    expect(melbourneDay('2020-07-01T14:00:00.000Z')).toBe('2020-07-02');
  });

  it('counts whole days between calendar days, across a daylight saving change', () => {
    expect(daysBetween('2020-01-01', '2020-01-31')).toBe(30);
    expect(daysBetween('2020-04-04', '2020-04-06')).toBe(2);
    expect(daysBetween('2020-01-31', '2020-01-01')).toBe(-30);
  });

  it('writes dates the Australian way, in Melbourne time', () => {
    expect(formatDate('2020-01-29T13:00:00.000Z')).toMatch(/^Thu,? 30 Jan 2020$/u);
    expect(formatDateTime('2020-01-02T00:00:00.000Z')).toMatch(/^2 Jan 2020,? 11:00\s?am$/iu);
  });

  it('says how far a due day is from today', () => {
    expect(describeDue('2020-01-10', '2020-01-10')).toBe('due today');
    expect(describeDue('2020-01-11', '2020-01-10')).toBe('1 day left');
    expect(describeDue('2020-01-13', '2020-01-10')).toBe('3 days left');
    expect(describeDue('2020-01-09', '2020-01-10')).toBe('1 day overdue');
    expect(describeDue('2020-01-01', '2020-01-10')).toBe('9 days overdue');
  });

  it('shows a source date only as precisely as it is known', () => {
    const at = '2020-01-02T01:00:00.000Z';
    expect(formatWhen({ at, precision: 'exact' })).toBe(formatDateTime(at));
    expect(formatWhen({ at, precision: 'day' })).toBe(formatDate(at));
    expect(formatWhen({ at, precision: 'month' })).toBe('January 2020');
    expect(formatWhen({ at, by: '2020-01-16T01:00:00.000Z', precision: 'range' })).toBe(
      `${formatDate(at)} to ${formatDate('2020-01-16T01:00:00.000Z')}`,
    );
    expect(formatWhen({ at: null, precision: 'unknown' })).toBe('Date unknown');
  });
});
