import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { caseMatters, outstandingDeadlines, visibleCases } from '@/views/records';
import { caseTimeline } from '@/views/timeline';

import { testPayload } from './helpers/payload';

let payload: Payload;
let owner: Awaited<ReturnType<Payload['create']>>;
let collaborator: Awaited<ReturnType<Payload['create']>>;
let mine: number;
let theirs: number;
let firstMatter: number;
let secondMatter: number;

const asUser = (user: object) => ({ payload, user: { ...user, collection: 'users' } }) as never;
const day = (date: string) => `${date}T02:00:00.000Z`;

describe('deadline and timeline screens', () => {
  beforeAll(async () => {
    payload = await testPayload();
    owner = await payload.create({
      collection: 'users',
      data: { allCases: true, email: 'views-owner@example.com', password: 'a-long-test-password' },
    });
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Views Test Agency', kind: 'agency' },
    });
    mine = (await payload.create({ collection: 'cases', data: { name: 'Views case one' } })).id;
    theirs = (await payload.create({ collection: 'cases', data: { name: 'Views case two' } })).id;
    collaborator = await payload.create({
      collection: 'users',
      data: {
        cases: [{ case: mine }],
        email: 'views-collaborator@example.com',
        password: 'a-long-test-password',
      },
    });

    const matter = async (reference: string, caseId: number) =>
      (
        await payload.create({
          collection: 'matters',
          data: { reference, title: reference, kind: 'request', body: body.id, case: caseId },
        })
      ).id;
    firstMatter = await matter('VIEW-0001', mine);
    secondMatter = await matter('VIEW-0002', mine);
    const otherMatter = await matter('VIEW-0003', theirs);

    const source = async (title: string, matterId: number, caseId: number, occurredAt: string) =>
      (
        await payload.create({
          collection: 'sources',
          data: {
            title,
            matter: [matterId],
            case: caseId,
            occurredAt,
            direction: 'received',
            channel: 'email',
          },
        })
      ).id;
    const notice = await source('Notice', firstMatter, mine, day('2020-01-02'));
    const reply = await source('Reply', firstMatter, mine, day('2020-01-20'));
    const letter = await source('Letter', secondMatter, mine, day('2020-01-05'));
    const elsewhere = await source('Elsewhere', otherMatter, theirs, day('2020-01-03'));

    const deadline = async (
      summary: string,
      matterId: number,
      caseId: number,
      setBy: number,
      dueOn: string,
      ending: { closedAs?: 'letPass'; metBy?: number; replacedBy?: number } = {},
    ) =>
      payload.create({
        collection: 'deadlines',
        data: {
          summary,
          matter: [matterId],
          case: caseId,
          owedBy: { relationTo: 'bodies', value: body.id },
          setBy,
          setOn: day('2020-01-02'),
          dueOn,
          ...ending,
        },
      });
    await deadline('Answered', firstMatter, mine, notice, day('2020-01-25'), { metBy: reply });
    const late = await deadline('Late reply', firstMatter, mine, notice, day('2020-01-30'));
    await deadline('Extended', firstMatter, mine, notice, day('2020-01-12'), {
      replacedBy: late.id,
    });
    await deadline('Let go', firstMatter, mine, notice, day('2020-01-15'), { closedAs: 'letPass' });
    await deadline('Next step', secondMatter, mine, letter, day('2020-03-01'));
    await deadline('Other case', otherMatter, theirs, elsewhere, day('2020-02-01'));
    const trashed = await deadline('Trashed', secondMatter, mine, letter, day('2020-01-10'));
    await payload.update({
      collection: 'deadlines',
      id: trashed.id,
      data: { deletedAt: new Date().toISOString() },
    });
  });

  it('lists every open deadline in every case for an owner, soonest first, leaving out replaced and closed ones', async () => {
    const list = await outstandingDeadlines(asUser(owner));
    expect(list.map((d) => d.summary)).toStrictEqual(['Late reply', 'Other case', 'Next step']);
    expect(list[0]).toMatchObject({
      case: { name: 'Views case one' },
      dueDay: '2020-01-30',
      matter: { reference: 'VIEW-0001' },
      owedBy: { id: expect.any(Number), kind: 'body', name: 'Views Test Agency' },
    });
  });

  it('lists only the assigned cases for anyone else', async () => {
    const list = await outstandingDeadlines(asUser(collaborator));
    expect(list.map((d) => d.summary)).toStrictEqual(['Late reply', 'Next step']);
    expect((await visibleCases(asUser(collaborator))).map((c) => c.name)).toStrictEqual([
      'Views case one',
    ]);
  });

  it('lists only the case picked in the case filter, when one is picked', async () => {
    const list = await outstandingDeadlines(asUser(owner), theirs);
    expect(list.map((d) => d.summary)).toStrictEqual(['Other case']);
  });

  it("puts a case's sources and deadlines in date order, with each deadline's status", async () => {
    const timeline = await caseTimeline(asUser(owner), { caseId: mine, today: '2020-02-01' });
    expect(
      timeline.map((e) => (e.kind === 'source' ? e.title : `${e.summary}: ${e.status}`)),
    ).toStrictEqual([
      'Notice',
      'Letter',
      'Extended: replaced',
      'Let go: letPass',
      'Reply',
      'Answered: met',
      'Late reply: overdue',
      'Next step: outstanding',
    ]);
  });

  it('narrows a timeline to one matter', async () => {
    const timeline = await caseTimeline(asUser(owner), {
      caseId: mine,
      matterId: secondMatter,
      today: '2020-02-01',
    });
    expect(timeline.map((e) => e.matter?.reference)).toStrictEqual(['VIEW-0002', 'VIEW-0002']);
    expect((await caseMatters(asUser(owner), mine)).map((m) => m.reference)).toStrictEqual([
      'VIEW-0001',
      'VIEW-0002',
    ]);
  });

  it('shows nothing of a case the viewer is not assigned', async () => {
    const timeline = await caseTimeline(asUser(collaborator), {
      caseId: theirs,
      today: '2020-02-01',
    });
    expect(timeline).toStrictEqual([]);
    await expect(caseMatters(asUser(collaborator), theirs)).resolves.toStrictEqual([]);
  });
});
