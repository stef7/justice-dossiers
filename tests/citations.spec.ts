import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseId: number;
let matterId: number;
let actId: number;
let decisionId: number;

const source = async (title: string, citations: { authority: number; pinpoint?: string }[]) =>
  payload.create({
    collection: 'sources',
    data: {
      case: caseId,
      channel: 'email',
      citations,
      direction: 'received',
      matter: [matterId],
      occurredAt: '2020-01-02T03:04:00.000Z',
      title,
    },
  });

describe('citations', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'agency', name: 'Citations Test Agency' },
    });
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Citations case' } })).id;
    matterId = (
      await payload.create({
        collection: 'matters',
        data: { body: body.id, case: caseId, kind: 'review', reference: 'CIT-0001', title: 'X' },
      })
    ).id;
    actId = (
      await payload.create({
        collection: 'authorities',
        data: { citation: 'Citations Test Act 2000', kind: 'legislation' },
      })
    ).id;
    decisionId = (
      await payload.create({
        collection: 'authorities',
        data: { citation: 'Example v Example [2000] XYZ 1', kind: 'decision' },
      })
    ).id;
  });

  it('lets a source cite authorities, each with an optional pinpoint', async () => {
    const created = await source('Cites two', [
      { authority: decisionId, pinpoint: 'para 17' },
      { authority: actId },
    ]);
    const found = await payload.findByID({ collection: 'sources', depth: 0, id: created.id });
    expect(found.citations).toMatchObject([
      { authority: decisionId, pinpoint: 'para 17' },
      { authority: actId },
    ]);
  });

  it('lets a matter cite an authority', async () => {
    const updated = await payload.update({
      collection: 'matters',
      data: { citations: [{ authority: actId, pinpoint: 's 11A(5)' }] },
      depth: 0,
      id: matterId,
    });
    expect(updated.citations).toMatchObject([{ authority: actId, pinpoint: 's 11A(5)' }]);
  });

  it('refuses a citation with no authority', async () => {
    await expect(
      // @ts-expect-error authority is required: the type checker refuses this too
      source('No authority', [{ pinpoint: 'para 1' }]),
    ).rejects.toThrow(/authority/iu);
  });

  it('finds the sources that cite an authority', async () => {
    await source('Cites the act only', [{ authority: actId, pinpoint: 's 1' }]);
    const found = await payload.find({
      collection: 'sources',
      where: { 'citations.authority': { equals: decisionId } },
    });
    expect(found.docs.map((doc) => doc.title)).toStrictEqual(['Cites two']);
  });

  it('keeps earlier citations in the history', async () => {
    const created = await source('Changes its mind', [{ authority: actId, pinpoint: 's 2' }]);
    await payload.update({
      collection: 'sources',
      data: { citations: [{ authority: decisionId }] },
      id: created.id,
    });
    const versions = await payload.findVersions({
      collection: 'sources',
      depth: 0,
      sort: 'createdAt',
      where: { parent: { equals: created.id } },
    });
    expect(versions.docs[0]?.version.citations).toMatchObject([
      { authority: actId, pinpoint: 's 2' },
    ]);
  });

  it('shows on each authority the sources and matters that cite it', async () => {
    const act = await payload.findByID({ collection: 'authorities', depth: 1, id: actId });
    const titles = (act.citedBySources?.docs ?? []).map((doc) =>
      typeof doc === 'object' ? doc.title : doc,
    );
    expect(titles).toStrictEqual(expect.arrayContaining(['Cites two', 'Cites the act only']));
    expect(titles).not.toContain('Changes its mind');
    const matters = (act.citedByMatters?.docs ?? []).map((doc) =>
      typeof doc === 'object' ? doc.id : doc,
    );
    expect(matters).toStrictEqual([matterId]);
  });
});
