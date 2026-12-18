import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;

describe('trash', () => {
  beforeAll(async () => {
    payload = await testPayload();
  });

  it('keeps a deleted record, and its history, until it is deleted for good', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'other', name: 'Trash Test Body' },
    });
    await payload.update({ collection: 'bodies', data: { shortName: 'TTB' }, id: body.id });

    await payload.update({
      collection: 'bodies',
      data: { deletedAt: new Date().toISOString() },
      id: body.id,
    });

    const listed = await payload.find({
      collection: 'bodies',
      where: { name: { equals: 'Trash Test Body' } },
    });
    expect(listed.totalDocs).toBe(0);

    const trashed = await payload.findByID({ collection: 'bodies', id: body.id, trash: true });
    expect(trashed.deletedAt).toBeTruthy();

    const versions = await payload.findVersions({
      collection: 'bodies',
      trash: true,
      where: { parent: { equals: body.id } },
    });
    expect(versions.totalDocs).toBeGreaterThanOrEqual(2);

    const restored = await payload.update({
      collection: 'bodies',
      data: { deletedAt: null },
      id: body.id,
      trash: true,
    });
    expect(restored.deletedAt ?? null).toBeNull();
  });
});
