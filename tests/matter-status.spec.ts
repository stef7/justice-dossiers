import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseId: number;
let bodyId: number;
let refused: number;

const matter = async (reference: string, data: Record<string, unknown> = {}) =>
  payload.create({
    collection: 'matters',
    data: {
      reference,
      title: reference,
      kind: 'request',
      body: bodyId,
      case: caseId,
      ...data,
    } as never,
  });

describe('matter status and outcome, and new body kinds', () => {
  beforeAll(async () => {
    payload = await testPayload();
    bodyId = (
      await payload.create({
        collection: 'bodies',
        data: { name: 'Status Test Charity', kind: 'charity' },
      })
    ).id;
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Status test case' } })).id;
    refused = (
      await payload.create({
        collection: 'terms',
        data: { list: 'matter-outcome', name: 'Status test refused' },
      })
    ).id;
  });

  it('starts a matter as open, with no outcome', async () => {
    const created = await matter('STA-0001');
    expect(created.status).toBe('open');
    expect(created.outcome ?? null).toBeNull();
  });

  it('keeps an outcome, its date and other references', async () => {
    const created = await matter('STA-0002', {
      status: 'closed',
      outcome: refused,
      outcomeOn: '2020-03-01T00:00:00.000Z',
      otherReferences: ['SELF-ST-sta-request', 'STA/2'],
    });
    expect(created).toMatchObject({
      status: 'closed',
      outcome: { id: refused },
      otherReferences: ['SELF-ST-sta-request', 'STA/2'],
    });
  });

  it('refuses an outcome date with no outcome', async () => {
    await expect(matter('STA-0003', { outcomeOn: '2020-03-01T00:00:00.000Z' })).rejects.toThrow(
      /Outcome On/u,
    );
  });

  it('refuses an outcome from another term list', async () => {
    const kind = await payload.create({
      collection: 'terms',
      data: { list: 'source-kind', name: 'Status test kind' },
    });
    await expect(matter('STA-0004', { outcome: kind.id })).rejects.toThrow(/Outcome/u);
  });

  it('accepts a related entity as a body', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Status Test Related Entity', kind: 'related-entity' },
    });
    expect(body.kind).toBe('related-entity');
  });
});
