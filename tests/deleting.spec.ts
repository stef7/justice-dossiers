import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseId: number;
let bodyId: number;
let asCollaborator: {
  overrideAccess: false;
  user: Record<string, unknown> & { collection: 'users' };
};

const trashing = { deletedAt: new Date().toISOString() };

const matter = async (reference: string) =>
  payload.create({
    collection: 'matters',
    data: { body: bodyId, case: caseId, kind: 'request', reference, title: 'Example' },
  });

describe('deleting', () => {
  beforeAll(async () => {
    payload = await testPayload();
    await payload.create({
      collection: 'users',
      data: { email: 'deleting-owner@example.com', password: 'a-long-test-password' },
    });
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Deleting case' } })).id;
    bodyId = (
      await payload.create({
        collection: 'bodies',
        data: { kind: 'agency', name: 'Deleting Agency' },
      })
    ).id;
    const user = await payload.create({
      collection: 'users',
      data: {
        cases: [{ case: caseId }],
        email: 'deleting-collaborator@example.com',
        password: 'a-long-test-password',
      },
    });
    asCollaborator = { overrideAccess: false, user: { ...user, collection: 'users' } };
  });

  it('lets a collaborator move a record in their case to the trash', async () => {
    const { id } = await matter('DEL-0001');
    const trashed = await payload.update({
      collection: 'matters',
      data: trashing,
      id,
      ...asCollaborator,
    });
    expect(trashed.deletedAt).toBeTruthy();
  });

  it('refuses a collaborator deleting a record for good', async () => {
    const { id } = await matter('DEL-0002');
    await expect(payload.delete({ collection: 'matters', id, ...asCollaborator })).rejects.toThrow(
      /not allowed/iu,
    );
  });

  it('refuses a collaborator deleting a shared record at all', async () => {
    await expect(
      payload.update({ collection: 'bodies', data: trashing, id: bodyId, ...asCollaborator }),
    ).rejects.toThrow(/not allowed/iu);
    await expect(
      payload.delete({ collection: 'bodies', id: bodyId, ...asCollaborator }),
    ).rejects.toThrow(/not allowed/iu);
  });

  it('keeps the records of a case set to keep everything', async () => {
    const doomed = await payload.create({
      collection: 'cases',
      data: { name: 'Doomed case', whenDeleted: 'keep' },
    });
    const { id } = await payload.create({
      collection: 'matters',
      data: {
        body: bodyId,
        case: doomed.id,
        kind: 'request',
        reference: 'DEL-0003',
        title: 'Kept',
      },
    });
    await payload.delete({ collection: 'cases', id: doomed.id });
    const kept = await payload.findByID({ collection: 'matters', depth: 0, id });
    expect(kept.deletedAt ?? null).toBeNull();
  });
});
