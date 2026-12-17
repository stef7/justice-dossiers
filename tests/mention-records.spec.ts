import type { Payload } from 'payload';

import type { User } from '@/payload-types';
import { beforeAll, describe, expect, it } from 'vitest';

import { sourceMentions, unplacedMentions } from '@/peek/dictionary';
import type { TextPart } from '@/peek/mentions';
import { peek } from '@/peek/peek';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseA: number;
let caseB: number;
let personA: number;
let matterId: number;
let actId: number;
let bodyId: number;
let plain: User;

const viewer = (user: User) => ({ payload, user: { ...user, collection: 'users' as const } });
const owner = () => ({ payload, user: { ...plain, allCases: true, collection: 'users' as const } });
/** A source in case A, as the mention checks read it. */
const source = () => ({ case: caseA, matter: [matterId], citations: [] });

const linked = (parts: TextPart[]) => parts.filter((part) => typeof part !== 'string');

describe('mentions of the records in a case', () => {
  beforeAll(async () => {
    payload = await testPayload();
    // The first account made becomes an owner, who sees everything: make it first, so the
    // account below is an ordinary one.
    await payload.create({
      collection: 'users',
      data: { email: 'mentions-owner@example.com', password: 'a-long-test-password' },
    });
    caseA = (await payload.create({ collection: 'cases', data: { name: 'Mentions case A' } })).id;
    caseB = (await payload.create({ collection: 'cases', data: { name: 'Mentions case B' } })).id;
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Mentions Test Office', kind: 'regulator', shortName: 'MTO' },
    });
    bodyId = body.id;
    actId = (
      await payload.create({
        collection: 'authorities',
        data: { citation: 'Mentions Test Act 2001', kind: 'legislation' },
      })
    ).id;
    matterId = (
      await payload.create({
        collection: 'matters',
        data: {
          reference: 'MEN-0001',
          title: 'Mentions',
          kind: 'request',
          body: body.id,
          case: caseA,
          citations: [{ authority: actId }],
        },
      })
    ).id;
    personA = (
      await payload.create({
        collection: 'people',
        data: { name: 'Robin Sample', aliases: ['Dr Sample'], case: [caseA] },
      })
    ).id;
    await payload.create({ collection: 'people', data: { name: 'Robin Sample', case: [caseB] } });
    await payload.create({
      collection: 'people',
      data: { name: 'Kim Hidden', case: [caseA], audience: 'core' },
    });
    plain = await payload.create({
      collection: 'users',
      data: {
        email: 'mentions-plain@example.com',
        password: 'a-long-test-password',
        cases: [{ case: caseA }],
      },
    });
  });

  it("links people from the text's own case only, even for someone who sees both cases", async () => {
    const { parts, unplaced } = await sourceMentions(
      owner(),
      source(),
      'Dr Sample wrote to the MTO about MEN-0001.',
    );
    expect(unplaced).toStrictEqual([]);
    expect(linked(parts).map((part) => [part.text, part.ref.type])).toStrictEqual([
      ['Dr Sample', 'people'],
      ['MTO', 'bodies'],
      ['MEN-0001', 'matters'],
    ]);
    expect(linked(parts)[0]?.ref.id).toBe(personA);
  });

  it('links a section to the Act its matter cites', async () => {
    const { parts } = await sourceMentions(viewer(plain), source(), 'refused under s 12(3)');
    expect(linked(parts)).toStrictEqual([
      {
        ref: { id: actId, label: 'Mentions Test Act 2001, s 12(3)', type: 'authorities' },
        text: 's 12(3)',
      },
    ]);
  });

  it('never links a record the viewer cannot read', async () => {
    const { parts, unplaced } = await sourceMentions(viewer(plain), source(), 'Kim Hidden called.');
    expect(parts).toStrictEqual(['Kim Hidden called.']);
    expect(unplaced).toStrictEqual([]);
  });

  it("links what a source's summary mentions inside its peek", async () => {
    const created = await payload.create({
      collection: 'sources',
      data: {
        title: 'Mentions summary',
        summary: 'Dr Sample refused it under s 9.',
        matter: [matterId],
        case: caseA,
        occurredAt: '2020-01-02T01:00:00.000Z',
        direction: 'received',
        channel: 'email',
      },
    });
    const seen = await peek(viewer(plain), 'sources', created.id);
    expect(seen?.excerpt).toBe('Dr Sample refused it under s 9.');
    expect(
      linked(seen?.excerptParts ?? []).map((part) => [part.text, part.ref.type]),
    ).toStrictEqual([
      ['Dr Sample', 'people'],
      ['s 9', 'authorities'],
    ]);
  });

  it('lists the mentions that could not be linked, with where they are', async () => {
    await payload.create({
      collection: 'people',
      data: { name: 'Sam Sample', aliases: ['Dr Sample'], case: [caseA] },
    });
    await payload.create({
      collection: 'sources',
      data: {
        title: 'Mentions ambiguous',
        // The section is placed by the Act the matter cites, so only the name is listed.
        text: 'Dr Sample wrote under s 12(3).',
        matter: [matterId],
        case: caseA,
        occurredAt: '2020-01-03T01:00:00.000Z',
        direction: 'received',
        channel: 'email',
      },
    });
    const found = (await unplacedMentions(viewer(plain))).filter(
      (item) => item.source.label === 'Mentions ambiguous',
    );
    expect(found).toStrictEqual([
      {
        case: { id: caseA, name: 'Mentions case A' },
        field: 'text',
        reason: 'ambiguous',
        source: expect.objectContaining({ type: 'sources' }),
        text: 'Dr Sample',
        when: expect.objectContaining({ at: '2020-01-03T01:00:00.000Z' }),
      },
    ]);
  });

  it('lists a section when its source and matters cite no Act', async () => {
    const uncited = await payload.create({
      collection: 'matters',
      data: { title: 'Mentions uncited', kind: 'request', case: caseA, body: bodyId },
    });
    await payload.create({
      collection: 'sources',
      data: {
        title: 'Mentions no Act',
        summary: 'Refused under s 5.',
        matter: [uncited.id],
        case: caseA,
        occurredAt: '2020-01-04T01:00:00.000Z',
        direction: 'received',
        channel: 'email',
      },
    });
    const found = (await unplacedMentions(viewer(plain), caseA)).filter(
      (item) => item.source.label === 'Mentions no Act',
    );
    expect(found).toStrictEqual([
      {
        case: { id: caseA, name: 'Mentions case A' },
        field: 'summary',
        reason: 'no-act',
        source: expect.objectContaining({ type: 'sources' }),
        text: 's 5',
        when: expect.objectContaining({ at: '2020-01-04T01:00:00.000Z' }),
      },
    ]);
  });

  it('links a recorded section, and peeks at it with its reminders', async () => {
    await payload.update({ collection: 'authorities', id: actId, data: { shortName: 'MT Act' } });
    const recorded = await payload.create({
      collection: 'provisions',
      data: {
        authority: actId,
        reminder: 'Personal privacy exemption',
        section: '14',
        subsections: [{ pinpoint: '(2)', reminder: 'Consult the person first' }],
        what: 'Exempts personal information whose release would be unreasonable.',
      },
    });
    const { parts } = await sourceMentions(viewer(plain), source(), 'the MT Act s 14(2) applies');
    expect(linked(parts)).toStrictEqual([
      { ref: { id: recorded.id, label: 's 14(2)', type: 'provisions' }, text: 's 14(2)' },
    ]);
    const seen = await peek(viewer(plain), 'provisions', recorded.id);
    expect(seen).toMatchObject({
      excerpt: 'Exempts personal information whose release would be unreasonable.',
      facts: [
        { label: 'Of', refs: [{ id: actId, type: 'authorities' }] },
        { label: '(2)', text: 'Consult the person first' },
      ],
      gist: 'Personal privacy exemption',
      kind: 'Section',
      ref: { id: recorded.id, label: 's 14', type: 'provisions' },
    });
  });
});
