import { describe, expect, it } from 'vitest';

import { linkMentions } from '@/peek/mentions';
import type { KnownAct, MentionEntry } from '@/peek/mentions';
import type { PeekRef } from '@/peek/shape';

const person: PeekRef = { id: 1, label: 'Alex Example', type: 'people' };
const office: PeekRef = { id: 2, label: 'Example Information Office', type: 'bodies' };
const matter: PeekRef = { id: 3, label: 'REQ-0001 · A request', type: 'matters' };
const act: PeekRef = { id: 4, label: 'Freedom of Information Act 1982', type: 'authorities' };
const otherAct: PeekRef = { id: 5, label: 'Privacy Act 1988', type: 'authorities' };

const known: KnownAct[] = [
  {
    names: [act.label, 'FOI Act'],
    ref: act,
    sections: [{ id: 40, section: '47F' }],
  },
  { names: [otherAct.label], ref: otherAct, sections: [] },
];
const section47F: PeekRef = { id: 40, label: 's 47F(1)', type: 'provisions' };

const entries: MentionEntry[] = [
  { phrase: 'Alex Example', ref: person },
  { phrase: 'Example', ref: person },
  { phrase: 'Example Information Office', ref: office },
  { phrase: 'EIO', ref: office },
  { phrase: 'REQ-0001', ref: matter },
];

describe('mentions of records in text', () => {
  it('links whole names and references, longest first, and keeps every word as written', () => {
    const text = 'Alex Example of the Example Information Office (EIO) decided REQ-0001.';
    const { parts } = linkMentions(text, entries);
    expect(parts).toStrictEqual([
      { ref: person, text: 'Alex Example' },
      ' of the ',
      { ref: office, text: 'Example Information Office' },
      ' (',
      { ref: office, text: 'EIO' },
      ') decided ',
      { ref: matter, text: 'REQ-0001' },
      '.',
    ]);
    expect(parts.map((part) => (typeof part === 'string' ? part : part.text)).join('')).toBe(text);
  });

  it('leaves parts of longer words alone', () => {
    const { parts } = linkMentions('Examples and EIOs and REQ-00012', entries);
    expect(parts).toStrictEqual(['Examples and EIOs and REQ-00012']);
  });

  it('matches a name across a line break', () => {
    const { parts } = linkMentions('from Alex\nExample today', entries);
    expect(parts[1]).toStrictEqual({ ref: person, text: 'Alex\nExample' });
  });

  it('leaves a name that fits two records plain, and lists it', () => {
    const twin: PeekRef = { id: 9, label: 'Sam Example', type: 'people' };
    const { parts, unplaced } = linkMentions('Ms Example replied.', [
      ...entries,
      { phrase: 'Example', ref: twin },
    ]);
    expect(parts).toStrictEqual(['Ms Example replied.']);
    expect(unplaced).toStrictEqual([{ reason: 'ambiguous', text: 'Example' }]);
  });

  it('skips names too short to be safe', () => {
    const { parts } = linkMentions('an AB note', [{ phrase: 'AB', ref: office }]);
    expect(parts).toStrictEqual(['an AB note']);
  });

  it('links a section to the one Act the record cites, with its pinpoint', () => {
    const { parts } = linkMentions('refused under s 47F and section 24AB(6)(b).', [], [act]);
    expect(parts).toStrictEqual([
      'refused under ',
      { ref: { ...act, label: 'Freedom of Information Act 1982, s 47F' }, text: 's 47F' },
      ' and ',
      {
        ref: { ...act, label: 'Freedom of Information Act 1982, s 24AB(6)(b)' },
        text: 'section 24AB(6)(b)',
      },
      '.',
    ]);
  });

  it('leaves a section plain when no Act, or more than one, is cited', () => {
    expect(linkMentions('under s 47F', []).unplaced).toStrictEqual([
      { reason: 'no-act', text: 's 47F' },
    ]);
    expect(linkMentions('under s 47F', [], [act, otherAct]).unplaced).toStrictEqual([
      { reason: 'several-acts', text: 's 47F' },
    ]);
  });

  it('links a section to the Act named just after it, even when several are cited', () => {
    const { parts } = linkMentions('see s 6 of the Privacy Act 1988', [], [act, otherAct], known);
    expect(parts[1]).toStrictEqual({
      ref: { ...otherAct, label: 'Privacy Act 1988, s 6' },
      text: 's 6',
    });
  });

  it('links a section to the Act named just before it, by its short name', () => {
    const { parts } = linkMentions('the FOI Act s 11A applies', [], [], known);
    expect(parts[1]).toStrictEqual({
      ref: { ...act, label: 'Freedom of Information Act 1982, s 11A' },
      text: 's 11A',
    });
  });

  it('links a recorded section to its own record, keeping the pinpoint', () => {
    const { parts } = linkMentions('exempt under s 47F(1).', [], [act], known);
    expect(parts).toStrictEqual(['exempt under ', { ref: section47F, text: 's 47F(1)' }, '.']);
  });

  it('prefers the Act named next to a section over the one cited', () => {
    const { parts } = linkMentions('s 47F of the Privacy Act 1988', [], [act], known);
    expect(parts[0]).toMatchObject({ ref: { id: otherAct.id, type: 'authorities' } });
  });

  it('finds a section written with capitals', () => {
    const { parts } = linkMentions('Section 15 and S 16 and S. 17', [], [act]);
    expect(parts.filter((part) => typeof part !== 'string')).toStrictEqual([
      { ref: { ...act, label: 'Freedom of Information Act 1982, s 15' }, text: 'Section 15' },
      { ref: { ...act, label: 'Freedom of Information Act 1982, s 16' }, text: 'S 16' },
      { ref: { ...act, label: 'Freedom of Information Act 1982, s 17' }, text: 'S. 17' },
    ]);
  });

  it('links a name of two or more words in any capitals', () => {
    const { parts } = linkMentions(
      'ALEX EXAMPLE wrote to the example information office.',
      entries,
    );
    expect(parts).toStrictEqual([
      { ref: person, text: 'ALEX EXAMPLE' },
      ' wrote to the ',
      { ref: office, text: 'example information office' },
      '.',
    ]);
  });

  it('links a one-word name only in its own capitals, and lists nothing else', () => {
    const will: PeekRef = { id: 7, label: 'Will', type: 'people' };
    const { parts, unplaced } = linkMentions('Will said he will reply. WILL', [
      { phrase: 'Will', ref: will },
    ]);
    expect(parts).toStrictEqual([{ ref: will, text: 'Will' }, ' said he will reply. WILL']);
    expect(unplaced).toStrictEqual([]);
  });

  it('never reads the "s" after an apostrophe as a section', () => {
    const text = "Alex's 2 letters and the office’s 3 replies";
    expect(linkMentions(text, [], [act])).toStrictEqual({ parts: [text], unplaced: [] });
  });

  it('links each number in a range or list of sections', () => {
    const fullName = 'Freedom of Information Act 1982';
    const { parts } = linkMentions('ss 27–29 and sections 47F, 47G or 50; s 3-4', [], [act], known);
    expect(parts).toStrictEqual([
      { ref: { ...act, label: `${fullName}, s 27` }, text: 'ss 27' },
      '–',
      { ref: { ...act, label: `${fullName}, s 29` }, text: '29' },
      ' and ',
      { ref: { ...section47F, label: 's 47F' }, text: 'sections 47F' },
      ', ',
      { ref: { ...act, label: `${fullName}, s 47G` }, text: '47G' },
      ' or ',
      { ref: { ...act, label: `${fullName}, s 50` }, text: '50' },
      '; ',
      { ref: { ...act, label: `${fullName}, s 3` }, text: 's 3' },
      '-',
      { ref: { ...act, label: `${fullName}, s 4` }, text: '4' },
    ]);
  });

  it('keeps a number after one section plain unless a dash joins it', () => {
    const { parts } = linkMentions('under s 5, 12 people and s 6 and 7 days', [], [act]);
    expect(parts.filter((part) => typeof part !== 'string').map((part) => part.text)).toStrictEqual(
      ['s 5', 's 6'],
    );
  });

  it('links a range of subsections in the same section', () => {
    const fullName = 'Freedom of Information Act 1982';
    const { parts } = linkMentions('see s 20(2)-(3) and s 22(1)(a)–(c)', [], [act]);
    expect(parts.filter((part) => typeof part !== 'string')).toStrictEqual([
      { ref: { ...act, label: `${fullName}, s 20(2)` }, text: 's 20(2)' },
      { ref: { ...act, label: `${fullName}, s 20(3)` }, text: '(3)' },
      { ref: { ...act, label: `${fullName}, s 22(1)(a)` }, text: 's 22(1)(a)' },
      { ref: { ...act, label: `${fullName}, s 22(1)(c)` }, text: '(c)' },
    ]);
  });
});
