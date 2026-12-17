import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseA: number;
let caseB: number;
let first: number;
let second: number;
let elsewhere: number;
let bodyId: number;

const source = async (data: Record<string, unknown>) =>
  payload.create({
    collection: 'sources',
    data: {
      title: 'Sharing test',
      matter: [first],
      case: caseA,
      occurredAt: '2020-01-02T01:00:00.000Z',
      direction: 'received',
      channel: 'email',
      ...data,
    },
  });

const matter = async (reference: string, caseId: number, body: number) =>
  (
    await payload.create({
      collection: 'matters',
      data: { reference, title: reference, kind: 'request', body, case: caseId },
    })
  ).id;

describe('sharing between matters, sources and files', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const body = (
      await payload.create({
        collection: 'bodies',
        data: { name: 'Sharing Test Agency', kind: 'agency' },
      })
    ).id;
    caseA = (await payload.create({ collection: 'cases', data: { name: 'Sharing case A' } })).id;
    caseB = (await payload.create({ collection: 'cases', data: { name: 'Sharing case B' } })).id;
    bodyId = body;
    first = await matter('SHR-0001', caseA, body);
    second = await matter('SHR-0002', caseA, body);
    elsewhere = await matter('SHR-0003', caseB, body);
  });

  it('lets one source belong to two matters equally', async () => {
    const created = await source({ matter: [first, second] });
    const found = await payload.find({
      collection: 'sources',
      where: { and: [{ id: { equals: created.id } }, { matter: { equals: second } }] },
    });
    expect(found.totalDocs).toBe(1);
  });

  it('refuses a matter from another case', async () => {
    await expect(source({ matter: [first, elsewhere] })).rejects.toThrow(/Matter/u);
  });

  it('refuses a source with no matter', async () => {
    await expect(source({ matter: [] })).rejects.toThrow(/Matter/u);
  });

  it('lets one deadline belong to two matters', async () => {
    const setBy = await source({});
    const deadline = await payload.create({
      collection: 'deadlines',
      data: {
        summary: 'Shared deadline',
        matter: [first, second],
        case: caseA,
        owedBy: { relationTo: 'bodies', value: bodyId },
        setBy: setBy.id,
        setOn: '2020-01-02T00:00:00.000Z',
        dueOn: '2020-02-02T00:00:00.000Z',
        // Met, so it stays off the outstanding list other test files check.
        metBy: setBy.id,
      },
    });
    expect(deadline.matter).toHaveLength(2);
  });

  it('lists the parts a source contains', async () => {
    const release = await source({ title: 'Release bundle' });
    await source({ title: 'Document 1', partOf: release.id, pages: '1-3' });
    await source({ title: 'Document 2', partOf: release.id, pages: '4' });
    const read = await payload.findByID({ collection: 'sources', id: release.id, depth: 1 });
    const titles = (read.contains?.docs ?? []).map((doc) =>
      typeof doc === 'object' ? doc.title : doc,
    );
    expect(titles).toStrictEqual(expect.arrayContaining(['Document 1', 'Document 2']));
  });

  it('refuses a source inside itself or inside one of its own parts', async () => {
    const outer = await source({ title: 'Outer' });
    const inner = await source({ title: 'Inner', partOf: outer.id });
    await expect(
      payload.update({ collection: 'sources', id: outer.id, data: { partOf: outer.id } }),
    ).rejects.toThrow(/Part Of/u);
    await expect(
      payload.update({ collection: 'sources', id: outer.id, data: { partOf: inner.id } }),
    ).rejects.toThrow(/Part Of/u);
  });

  it('lets several sources share one file', async () => {
    const hash = 'c'.repeat(64);
    await source({ sha256: hash });
    await expect(source({ sha256: hash })).resolves.toBeTruthy();
  });
});
