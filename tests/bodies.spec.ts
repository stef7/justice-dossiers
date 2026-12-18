import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;

describe('bodies', () => {
  beforeAll(async () => {
    payload = await testPayload();
  });

  it('accepts a valid body', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Example Agency', kind: 'agency' },
    });
    expect(body.name).toBe('Example Agency');
  });

  it('refuses a kind outside the allowed list', async () => {
    await expect(
      payload.create({
        collection: 'bodies',
        // @ts-expect-error not an allowed kind: the type checker refuses this too
        data: { name: 'Example Club', kind: 'club' },
      }),
    ).rejects.toThrow(/kind/iu);
  });

  it('refuses a duplicate name', async () => {
    await expect(
      payload.create({ collection: 'bodies', data: { name: 'Example Agency', kind: 'agency' } }),
    ).rejects.toThrow(/name/iu);
  });

  it('keeps a version for every change', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Example Regulator', kind: 'regulator' },
    });
    await payload.update({ collection: 'bodies', id: body.id, data: { shortName: 'ER' } });
    const versions = await payload.findVersions({
      collection: 'bodies',
      where: { parent: { equals: body.id } },
    });
    expect(versions.totalDocs).toBe(2);
  });
});
