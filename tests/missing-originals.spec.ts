import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { missingOriginals, sourcesWithOriginals } from '@/views/records';

import { testPayload } from './helpers/payload';

let payload: Payload;
let owner: object;
let collaborator: object;
let theirCase: number;

const asUser = (user: object) => ({ payload, user: { ...user, collection: 'users' } }) as never;
const titles = async (user: object) => (await missingOriginals(asUser(user))).map((s) => s.title);

describe('missing originals', () => {
  beforeAll(async () => {
    payload = await testPayload();
    owner = await payload.create({
      collection: 'users',
      data: {
        allCases: true,
        email: 'missing-owner@example.com',
        password: 'a-long-test-password',
      },
    });
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Missing Originals Agency', kind: 'agency' },
    });
    const mine = (await payload.create({ collection: 'cases', data: { name: 'Missing mine' } })).id;
    const theirs = (await payload.create({ collection: 'cases', data: { name: 'Missing theirs' } }))
      .id;
    theirCase = theirs;
    collaborator = await payload.create({
      collection: 'users',
      data: {
        cases: [{ case: mine }],
        email: 'missing-collaborator@example.com',
        password: 'a-long-test-password',
      },
    });
    const matter = async (reference: string, caseId: number) =>
      (
        await payload.create({
          collection: 'matters',
          data: { reference, title: reference, kind: 'request', body: body.id, case: caseId },
        })
      ).id;
    const myMatter = await matter('MISS-0001', mine);
    const theirMatter = await matter('MISS-0002', theirs);
    const stored = await payload.create({
      collection: 'media',
      data: { alt: 'Stored original', case: [mine] },
      file: {
        data: Buffer.from('missing-originals-stored'),
        mimetype: 'text/plain',
        name: 'stored.txt',
        size: 24,
      },
    });
    const recording = await payload.create({
      collection: 'media',
      data: { alt: 'Meeting recording', case: [mine] },
      file: {
        data: Buffer.from('missing-originals-recording'),
        mimetype: 'audio/mpeg',
        name: 'meeting.mp3',
        size: 27,
      },
    });

    const source = async (
      title: string,
      matterId: number,
      caseId: number,
      occurredAt: string,
      extra: object = {},
    ) =>
      payload.create({
        collection: 'sources',
        data: {
          title,
          matter: [matterId],
          case: caseId,
          occurredAt,
          direction: 'received',
          channel: 'email',
          ...extra,
        },
      });
    await source('Later letter', myMatter, mine, '2021-03-01T00:00:00.000Z', { channel: 'post' });
    await source('Early email', myMatter, mine, '2021-01-01T00:00:00.000Z');
    await source('Has its file', myMatter, mine, '2021-02-01T00:00:00.000Z', { file: stored.id });
    await source('A phone call', myMatter, mine, '2021-02-02T00:00:00.000Z', { channel: 'phone' });
    await source('A recorded meeting', myMatter, mine, '2021-02-03T00:00:00.000Z', {
      channel: 'in-person',
      file: recording.id,
    });
    await source('In another case', theirMatter, theirs, '2021-01-15T00:00:00.000Z');
    const trashed = await source('In the trash', myMatter, mine, '2021-01-20T00:00:00.000Z');
    await payload.update({
      collection: 'sources',
      id: trashed.id,
      data: { deletedAt: new Date().toISOString() },
    });
  });

  it('lists sources with no stored file, oldest first, leaving out calls, meetings and the trash', async () => {
    const list = await titles(owner);
    const ours = list.filter((t) =>
      [
        'Early email',
        'In another case',
        'Later letter',
        'Has its file',
        'A phone call',
        'A recorded meeting',
        'In the trash',
      ].includes(t),
    );
    expect(ours).toStrictEqual(['Early email', 'In another case', 'Later letter']);
  });

  it("shows a collaborator only their own cases' gaps", async () => {
    const list = await titles(collaborator);
    expect(list).toContain('Early email');
    expect(list).not.toContain('In another case');
  });

  it('shows only the case picked in the case filter, when one is picked', async () => {
    const list = (await missingOriginals(asUser(owner), theirCase)).map((s) => s.title);
    expect(list).toContain('In another case');
    expect(list).not.toContain('Early email');
  });

  it('counts sources that should have an original, and recorded calls or meetings', async () => {
    // The email, the letter, the one with its file and the recorded meeting; not the bare call.
    await expect(sourcesWithOriginals(asUser(collaborator))).resolves.toBe(4);
  });
});
