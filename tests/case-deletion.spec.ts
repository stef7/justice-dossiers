import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let bodyId: number;

const file = (name: string) => ({
  data: Buffer.from(name),
  mimetype: 'text/plain',
  name: `${name}.txt`,
  size: name.length,
});

describe('deleting a case', () => {
  beforeAll(async () => {
    payload = await testPayload();
    bodyId = (
      await payload.create({
        collection: 'bodies',
        data: { kind: 'agency', name: 'Case Deletion Agency' },
      })
    ).id;
  });

  it('moves what only that case uses to the trash, by default', async () => {
    const doomed = await payload.create({ collection: 'cases', data: { name: 'Deleted case' } });
    const kept = await payload.create({ collection: 'cases', data: { name: 'Surviving case' } });
    expect(doomed.whenDeleted).toBe('trash-own');

    const matter = await payload.create({
      collection: 'matters',
      data: { body: bodyId, case: doomed.id, kind: 'request', reference: 'CD-0001', title: 'x' },
    });
    const source = await payload.create({
      collection: 'sources',
      data: {
        case: doomed.id,
        channel: 'email',
        direction: 'received',
        matter: [matter.id],
        occurredAt: '2020-01-01T00:00:00.000Z',
        title: 'x',
      },
    });
    const ownFile = await payload.create({
      collection: 'media',
      data: { alt: 'Only in the deleted case', case: [doomed.id] },
      file: file('own'),
    });
    const sharedFile = await payload.create({
      collection: 'media',
      data: { alt: 'Shared with the surviving case', case: [doomed.id, kept.id] },
      file: file('deletion-shared'),
    });

    await payload.delete({ collection: 'cases', id: doomed.id });

    const trashed = async (collection: 'matters' | 'media' | 'sources', id: number) =>
      (await payload.findByID({ collection, depth: 0, id, trash: true })).deletedAt;
    await expect(trashed('matters', matter.id)).resolves.toBeTruthy();
    await expect(trashed('sources', source.id)).resolves.toBeTruthy();
    await expect(trashed('media', ownFile.id)).resolves.toBeTruthy();

    const shared = await payload.findByID({ collection: 'media', depth: 0, id: sharedFile.id });
    expect(shared.deletedAt ?? null).toBeNull();
    expect(shared.case).toStrictEqual([kept.id]);
  });

  it('keeps everything when the case says so', async () => {
    const doomed = await payload.create({
      collection: 'cases',
      data: { name: 'Kept-contents case', whenDeleted: 'keep' },
    });
    const ownFile = await payload.create({
      collection: 'media',
      data: { alt: 'Kept file', case: [doomed.id] },
      file: file('kept'),
    });
    await payload.delete({ collection: 'cases', id: doomed.id });
    const still = await payload.findByID({ collection: 'media', depth: 0, id: ownFile.id });
    expect(still.deletedAt ?? null).toBeNull();
  });
});
