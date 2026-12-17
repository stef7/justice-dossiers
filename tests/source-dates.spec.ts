import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseId: number;
let matterId: number;

const source = async (data: Record<string, unknown>) =>
  payload.create({
    collection: 'sources',
    data: {
      title: 'Dates test',
      matter: [matterId],
      case: caseId,
      occurredAt: '2020-01-02T01:00:00.000Z',
      direction: 'received',
      channel: 'email',
      ...data,
    },
  });

describe('source dates and channels', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Dates Test Agency', kind: 'agency' },
    });
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Dates test case' } })).id;
    matterId = (
      await payload.create({
        collection: 'matters',
        data: {
          reference: 'DTS-0001',
          title: 'Example',
          kind: 'request',
          body: body.id,
          case: caseId,
        },
      })
    ).id;
  });

  it('treats a date as exact unless told otherwise', async () => {
    expect((await source({})).datePrecision).toBe('exact');
  });

  it('takes a range with an end after its start', async () => {
    const created = await source({
      datePrecision: 'range',
      occurredBy: '2020-01-16T01:00:00.000Z',
    });
    expect(created.occurredBy).toBe('2020-01-16T01:00:00.000Z');
  });

  it('refuses a range with no end, or an end before its start', async () => {
    await expect(source({ datePrecision: 'range' })).rejects.toThrow(/Occurred By/u);
    await expect(
      source({ datePrecision: 'range', occurredBy: '2019-12-01T01:00:00.000Z' }),
    ).rejects.toThrow(/Occurred By/u);
  });

  it('refuses an end date on anything but a range', async () => {
    await expect(source({ occurredBy: '2020-01-16T01:00:00.000Z' })).rejects.toThrow(
      /Occurred By/u,
    );
  });

  it('needs a channel for anything sent or received, but not for a draft or an article', async () => {
    await expect(source({ channel: undefined })).rejects.toThrow(/Channel/u);
    await expect(source({ channel: undefined, direction: 'internal' })).resolves.toBeTruthy();
    await expect(source({ channel: undefined, direction: 'published' })).resolves.toBeTruthy();
  });

  it('takes the new channels', async () => {
    await expect(source({ channel: 'right-to-know' })).resolves.toBeTruthy();
    await expect(source({ channel: 'message' })).resolves.toBeTruthy();
  });

  it('keeps when a released document was made', async () => {
    const created = await source({ documentDate: '2026-05-01T00:00:00.000Z' });
    expect(created.documentDate).toContain('2026-05-01');
  });
});
