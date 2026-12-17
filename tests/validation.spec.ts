import { getPayload } from 'payload';
import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import config from '@/payload.config';

let payload: Payload;

describe('writes are validated', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config });
  });

  it('accepts a valid record', async () => {
    const user = await payload.create({
      collection: 'users',
      data: { email: 'valid@example.com', password: 'a-long-test-password' },
    });
    expect(user.email).toBe('valid@example.com');
  });

  it('refuses a record with a missing required value', async () => {
    await expect(
      // @ts-expect-error email is required: the type checker refuses this too
      payload.create({
        collection: 'users',
        data: { password: 'a-long-test-password' },
      }),
    ).rejects.toThrow(/email/iu);
  });

  it('refuses a record with an invalid value', async () => {
    await expect(
      payload.create({
        collection: 'users',
        data: { email: 'not-an-email', password: 'a-long-test-password' },
      }),
    ).rejects.toThrow(/email/iu);
  });

  it('refuses a duplicate of a unique value', async () => {
    await expect(
      payload.create({
        collection: 'users',
        data: { email: 'valid@example.com', password: 'a-long-test-password' },
      }),
    ).rejects.toThrow(/email/iu);
  });
});
