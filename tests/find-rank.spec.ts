import { describe, expect, it } from 'vitest';

import { excerptOf, markWords, rank, searchWords } from '@/views/findRank';

const record = (title: string, summary: string) => [
  { field: 'title', text: title, title: true },
  { field: 'summary', text: summary, title: false },
];

describe('find ranking', () => {
  it('splits the search into words the way the list search box does', () => {
    expect(searchWords('  Booking  CANCELLED booking ')).toStrictEqual(['booking', 'cancelled']);
  });

  it('ranks a title match above the same words in the body', () => {
    const inTitle = rank(record('Booking cancelled', 'A letter.'), 'booking');
    const inBody = rank(record('A letter', 'About the booking.'), 'booking');

    expect(inTitle.score).toBeGreaterThan(inBody.score);
  });

  it('ranks more mentions above fewer', () => {
    const often = rank(record('Letter', 'booking, booking and booking'), 'booking');
    const once = rank(record('Letter', 'booking'), 'booking');

    expect(often.score).toBeGreaterThan(once.score);
  });

  it('ranks a whole word above the same letters inside a longer word', () => {
    const whole = rank(record('Out of time', ''), 'time');
    const part = rank(record('Canberra Times', ''), 'time');

    expect(whole.score).toBeGreaterThan(part.score);
  });

  it('takes the excerpt from the body when the body matches', () => {
    const ranked = rank(record('Booking', 'The council cancelled the booking.'), 'booking');

    expect(ranked.field).toBe('summary');
    expect(ranked.excerpt.filter((part) => part.marked).map((part) => part.text)).toStrictEqual([
      'booking',
    ]);
  });

  it('cuts a long text down to the words around the match', () => {
    const long = `${'a '.repeat(200)}needle${' b'.repeat(200)}`;
    const text = excerptOf(long, ['needle'])
      .map((part) => part.text)
      .join('');

    expect(text.startsWith('…')).toBe(true);
    expect(text.endsWith('…')).toBe(true);
    expect(text).toContain('needle');
    expect(text.length).toBeLessThan(200);
  });

  it('highlights a word whatever its case, and treats regex characters as text', () => {
    expect(markWords('See s 30(1) and S 30(1).', ['s 30(1)'])).toStrictEqual([
      { marked: false, text: 'See ' },
      { marked: true, text: 's 30(1)' },
      { marked: false, text: ' and ' },
      { marked: true, text: 'S 30(1)' },
      { marked: false, text: '.' },
    ]);
  });
});
