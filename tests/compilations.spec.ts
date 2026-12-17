import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let actId: number;
let otherActId: number;
let caseId: number;
let matterId: number;

const source = async (citation: { authority: number; compilation?: number }) =>
  payload.create({
    collection: 'sources',
    data: {
      case: caseId,
      channel: 'email',
      citations: [citation],
      direction: 'received',
      matter: [matterId],
      occurredAt: '2020-01-02T03:04:00.000Z',
      title: 'Compilations example',
    },
  });

const compilation = async (of: number, label: string, asAt: string) =>
  payload.create({
    collection: 'compilations',
    data: { asAt, authority: of, label, url: 'https://example.com/act/compilation' },
  });

describe('compilations', () => {
  beforeAll(async () => {
    payload = await testPayload();
    actId = (
      await payload.create({
        collection: 'authorities',
        data: { citation: 'Compilations Test Act 2000', kind: 'legislation' },
      })
    ).id;
    otherActId = (
      await payload.create({
        collection: 'authorities',
        data: { citation: 'Other Compilations Test Act 2001', kind: 'legislation' },
      })
    ).id;
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'agency', name: 'Compilations Test Agency' },
    });
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Compilations case' } }))
      .id;
    matterId = (
      await payload.create({
        collection: 'matters',
        data: { body: body.id, case: caseId, kind: 'request', reference: 'CMP-0001', title: 'X' },
      })
    ).id;
  });

  it('records a compilation of an authority with its date and link', async () => {
    const created = await compilation(actId, 'Compilation No. 1', '2020-01-01T00:00:00.000Z');
    expect(created).toMatchObject({
      label: 'Compilation No. 1',
      url: 'https://example.com/act/compilation',
    });
  });

  it('needs a link', async () => {
    await expect(
      payload.create({
        collection: 'compilations',
        data: { asAt: '2020-01-01T00:00:00.000Z', authority: actId, label: 'No link', url: '' },
      }),
    ).rejects.toThrow(/Link/u);
  });

  it('lists recorded compilations on the authority, newest first', async () => {
    await compilation(actId, 'Compilation No. 2', '2021-01-01T00:00:00.000Z');
    const found = await payload.findByID({ collection: 'authorities', id: actId, depth: 1 });
    const labels = found.compilations?.docs?.map((doc) =>
      typeof doc === 'object' ? doc.label : doc,
    );
    expect(labels?.slice(0, 2)).toStrictEqual(['Compilation No. 2', 'Compilation No. 1']);
  });

  it('lets a citation name a compilation of the cited authority', async () => {
    const relied = await compilation(actId, 'Compilation No. 3', '2022-01-01T00:00:00.000Z');
    const created = await source({ authority: actId, compilation: relied.id });
    expect(created.citations?.[0]?.compilation).toMatchObject({ id: relied.id });
    const cited = await payload.findByID({ collection: 'compilations', id: relied.id, depth: 0 });
    expect(cited.citedBySources?.docs).toContain(created.id);
  });

  it('refuses a compilation of a different authority', async () => {
    const other = await compilation(otherActId, 'Compilation No. 1', '2020-01-01T00:00:00.000Z');
    await expect(source({ authority: actId, compilation: other.id })).rejects.toThrow(
      /Compilation/u,
    );
  });
});
