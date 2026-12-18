import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;

describe('authorities', () => {
  beforeAll(async () => {
    payload = await testPayload();
  });

  it('accepts a valid authority', async () => {
    const authority = await payload.create({
      collection: 'authorities',
      data: { citation: 'Example Act 2000 s 1', kind: 'legislation' },
    });
    expect(authority.citation).toBe('Example Act 2000 s 1');
  });

  it('refuses an authority with no citation', async () => {
    await expect(
      // @ts-expect-error citation is required: the type checker refuses this too
      payload.create({ collection: 'authorities', data: { kind: 'decision' } }),
    ).rejects.toThrow(/citation/iu);
  });

  it('refuses a duplicate citation', async () => {
    await expect(
      payload.create({
        collection: 'authorities',
        data: { citation: 'Example Act 2000 s 1', kind: 'legislation' },
      }),
    ).rejects.toThrow(/citation/iu);
  });
});
