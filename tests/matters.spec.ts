import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';
import { matterLabel, matterName } from '../src/views/records';

let payload: Payload;
let bodyId: number;
let caseId: number;

const unnumbered = async (title: string) =>
  payload.create({
    collection: 'matters',
    data: { title, kind: 'complaint', body: bodyId, case: caseId },
  });

describe('matters', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Matters Test Agency', kind: 'agency' },
    });
    bodyId = body.id;
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Matters test case' } }))
      .id;
  });

  it('accepts a valid matter, and one that arises from it', async () => {
    const request = await payload.create({
      collection: 'matters',
      data: {
        reference: 'REQ-0001',
        title: 'Example request',
        kind: 'request',
        body: bodyId,
        case: caseId,
      },
    });
    const review = await payload.create({
      collection: 'matters',
      data: {
        reference: 'REV-0001',
        title: 'Review of example request',
        kind: 'review',
        body: bodyId,
        case: caseId,
        parent: request.id,
      },
    });
    expect(review.parent).toMatchObject({ id: request.id });
  });

  it('refuses a matter with no body', async () => {
    await expect(
      // @ts-expect-error body is required: the type checker refuses this too
      payload.create({
        collection: 'matters',
        data: { reference: 'REQ-0002', title: 'No body', kind: 'request', case: caseId },
      }),
    ).rejects.toThrow(/body/iu);
  });

  it('refuses a link to a body that does not exist', async () => {
    await expect(
      payload.create({
        collection: 'matters',
        data: {
          reference: 'REQ-0003',
          title: 'Bad link',
          kind: 'request',
          body: 999_999,
          case: caseId,
        },
      }),
    ).rejects.toThrow(/body/iu);
  });

  it('refuses a duplicate reference', async () => {
    await expect(
      payload.create({
        collection: 'matters',
        data: {
          reference: 'REQ-0001',
          title: 'Duplicate',
          kind: 'request',
          body: bodyId,
          case: caseId,
        },
      }),
    ).rejects.toThrow(/reference/iu);
  });

  it('takes matters with no reference, as many as needed', async () => {
    const first = await unnumbered('Unnumbered complaint');
    const second = await unnumbered('Another unnumbered complaint');
    expect(first.reference ?? null).toBeNull();
    expect(second.id).not.toBe(first.id);
    expect(matterLabel(first)).toBe('Unnumbered complaint');
    expect(matterName(first)).toBe('Unnumbered complaint');
    expect(matterLabel({ reference: 'REQ-0001', title: 'A request' })).toBe('REQ-0001');
    expect(matterName({ reference: 'REQ-0001', title: 'A request' })).toBe('REQ-0001 · A request');
    // Our short name comes first, then the body's reference, then the title.
    const named = { reference: 'REQ-0001', shortName: 'R1', title: 'A request' };
    expect(matterLabel(named)).toBe('R1');
    expect(matterName(named)).toBe('R1 · A request');
    expect(
      matterLabel({ reference: null, shortName: 'Background', title: 'Background notes' }),
    ).toBe('Background');
    expect(matterLabel(null)).toBeNull();
  });
});
