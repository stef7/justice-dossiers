import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;

describe('users', () => {
  beforeAll(async () => {
    payload = await testPayload();
  });

  it('hashes passwords with a round count that Workers support', () => {
    expect(payload.config.auth.passwordHashIterations).toBe(100000);
  });

  it('makes the first account the owner, and no one after', async () => {
    const existing = await payload.count({ collection: 'users' });
    const first = await payload.create({
      collection: 'users',
      data: { email: 'first@example.com', password: 'a-long-test-password' },
    });
    const second = await payload.create({
      collection: 'users',
      data: { email: 'second@example.com', password: 'a-long-test-password' },
    });
    expect(first.allCases).toBe(existing.totalDocs === 0);
    expect(second.allCases).toBe(false);
  });

  it('does not let an ordinary user make themselves an owner', async () => {
    const user = await payload.create({
      collection: 'users',
      data: { email: 'ordinary@example.com', password: 'a-long-test-password' },
    });
    const updated = await payload.update({
      collection: 'users',
      id: user.id,
      data: { allCases: true },
      overrideAccess: false,
      user,
    });
    expect(updated.allCases).toBe(false);
  });

  it('refuses an account created by someone who is not an owner', async () => {
    const user = await payload.create({
      collection: 'users',
      data: { email: 'not-owner@example.com', password: 'a-long-test-password' },
    });
    await expect(
      payload.create({
        collection: 'users',
        data: { email: 'made-by-not-owner@example.com', password: 'a-long-test-password' },
        overrideAccess: false,
        user: { ...user, collection: 'users' },
      }),
    ).rejects.toThrow(/not allowed/iu);
  });
});
