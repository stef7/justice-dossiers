import { createHash } from 'node:crypto';

import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

type AsUser = { overrideAccess: false; user: Record<string, unknown> & { collection: 'users' } };

let payload: Payload;
let caseA: number;
let caseB: number;
let caseC: number;
let inA: AsUser;
let inC: AsUser;

const file = (name: string) => ({
  data: Buffer.from(name),
  mimetype: 'text/plain',
  name: `${name}.txt`,
  size: name.length,
});

/** The messages of a refused save, one per field. */
const refusal = async (promise: Promise<unknown>) =>
  promise.then(
    () => [] as string[],
    (error: unknown) =>
      (error as { data?: { errors?: { message: string }[] } }).data?.errors?.map(
        ({ message }) => message,
      ) ?? [],
  );

const collaborator = async (email: string, caseId: number) => {
  const user = await payload.create({
    collection: 'users',
    data: { cases: [{ case: caseId }], email, password: 'a-long-test-password' },
  });
  return { overrideAccess: false, user: { ...user, collection: 'users' } } satisfies AsUser;
};

const visibleAlts = async (as: AsUser) =>
  (await payload.find({ collection: 'media', ...as })).docs.map((doc) => doc.alt);

describe('files', () => {
  beforeAll(async () => {
    payload = await testPayload();
    await payload.create({
      collection: 'users',
      data: { email: 'files-owner@example.com', password: 'a-long-test-password' },
    });
    caseA = (await payload.create({ collection: 'cases', data: { name: 'Files case A' } })).id;
    caseB = (await payload.create({ collection: 'cases', data: { name: 'Files case B' } })).id;
    caseC = (await payload.create({ collection: 'cases', data: { name: 'Files case C' } })).id;
    inA = await collaborator('files-a@example.com', caseA);
    inC = await collaborator('files-c@example.com', caseC);
  });

  it('shows a file to every case it belongs to, and to no other', async () => {
    await payload.create({
      collection: 'media',
      data: { alt: 'Shared by A and C', case: [caseA, caseC] },
      file: file('shared'),
    });
    await payload.create({
      collection: 'media',
      data: { alt: 'Only in B', case: [caseB] },
      file: file('only-b'),
    });

    await expect(visibleAlts(inA)).resolves.toContain('Shared by A and C');
    await expect(visibleAlts(inC)).resolves.toContain('Shared by A and C');
    await expect(visibleAlts(inA)).resolves.not.toContain('Only in B');
    await expect(visibleAlts(inC)).resolves.not.toContain('Only in B');
  });

  it('refuses a file that belongs to no case', async () => {
    await expect(
      payload.create({ collection: 'media', data: { alt: 'Orphan' }, file: file('orphan') }),
    ).rejects.toThrow(/case/iu);
  });

  it("refuses a collaborator adding a file to a case that isn't theirs", async () => {
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'Sneaky', case: [caseA, caseB] },
        file: file('sneaky'),
        ...inA,
      }),
    ).rejects.toThrow(/case/iu);
  });
  it('works out the SHA-256 of an uploaded file', async () => {
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Hashed', case: [caseA] },
      file: file('hash-me'),
    });
    expect(media.sha256).toBe(createHash('sha256').update('hash-me').digest('hex'));
  });

  it('ignores a hash typed in by hand', async () => {
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'Typed hash', case: [caseA], sha256: 'f'.repeat(64) },
      file: file('typed-hash'),
    });
    expect(media.sha256).toBe(createHash('sha256').update('typed-hash').digest('hex'));

    const updated = await payload.update({
      collection: 'media',
      id: media.id,
      data: { alt: 'Renamed', sha256: 'f'.repeat(64) },
    });
    expect(updated.sha256).toBe(media.sha256);
  });

  it('refuses the same file twice, even under another name or in the trash', async () => {
    const first = await payload.create({
      collection: 'media',
      data: { alt: 'First copy', case: [caseA] },
      file: file('twice'),
    });
    await expect(
      refusal(
        payload.create({
          collection: 'media',
          data: { alt: 'Second copy', case: [caseB] },
          file: { ...file('twice'), name: 'other-name.txt' },
        }),
      ),
    ).resolves.toStrictEqual([expect.stringMatching(/already uploaded/iu)]);

    await payload.update({
      collection: 'media',
      id: first.id,
      data: { deletedAt: new Date().toISOString() },
    });
    await expect(
      refusal(
        payload.create({
          collection: 'media',
          data: { alt: 'Third copy', case: [caseA] },
          file: { ...file('twice'), name: 'third-name.txt' },
        }),
      ),
    ).resolves.toStrictEqual([expect.stringMatching(/already uploaded/iu)]);
  });
});
