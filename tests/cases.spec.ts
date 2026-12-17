import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;

describe('cases', () => {
  beforeAll(async () => {
    payload = await testPayload();
  });

  it('accepts a valid case', async () => {
    const created = await payload.create({ collection: 'cases', data: { name: 'Example case' } });
    expect(created.name).toBe('Example case');
  });

  it('refuses a duplicate name', async () => {
    await expect(
      payload.create({ collection: 'cases', data: { name: 'Example case' } }),
    ).rejects.toThrow(/name/iu);
  });

  it('refuses a matter that belongs to no case', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Cases Test Agency', kind: 'agency' },
    });
    await expect(
      payload.create({
        collection: 'matters',
        data: { reference: 'CASE-0000', title: 'No case', kind: 'request', body: body.id },
      }),
    ).rejects.toThrow(/case/iu);
  });

  it('keeps a user to the cases they are assigned', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Cases Test Regulator', kind: 'regulator' },
    });
    const mine = await payload.create({ collection: 'cases', data: { name: 'Assigned case' } });
    const other = await payload.create({ collection: 'cases', data: { name: 'Other case' } });
    const matter = (reference: string, caseId: number) => ({
      reference,
      title: 'Example',
      kind: 'request' as const,
      body: body.id,
      case: caseId,
    });
    await payload.create({ collection: 'matters', data: matter('CASE-0001', mine.id) });
    await payload.create({ collection: 'matters', data: matter('CASE-0002', other.id) });

    // The first account ever created is the owner, so make sure one exists first.
    await payload.create({
      collection: 'users',
      data: { email: 'owner@example.com', password: 'a-long-test-password' },
    });
    const user = await payload.create({
      collection: 'users',
      data: {
        email: 'assigned@example.com',
        password: 'a-long-test-password',
        cases: [{ case: mine.id }],
      },
    });
    const asUser = { overrideAccess: false, user: { ...user, collection: 'users' as const } };

    const visible = await payload.find({ collection: 'matters', ...asUser });
    expect(visible.docs.map((doc) => doc.reference)).toStrictEqual(['CASE-0001']);

    await expect(
      payload.create({ collection: 'matters', data: matter('CASE-0003', other.id), ...asUser }),
    ).rejects.toThrow(/.+/u);
  });
});
