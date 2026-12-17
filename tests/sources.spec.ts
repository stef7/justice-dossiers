import { createHash } from 'node:crypto';

import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;
let matterId: number;
let caseId: number;
const hash = 'a'.repeat(64);

const valid = () => ({
  title: 'Example email',
  matter: [matterId],
  case: caseId,
  occurredAt: '2020-01-02T03:04:00.000Z',
  direction: 'received' as const,
  channel: 'email' as const,
});

const upload = async (content: string) =>
  payload.create({
    collection: 'media',
    data: { alt: content, case: [caseId] },
    file: {
      data: Buffer.from(content),
      mimetype: 'text/plain',
      name: `${content}.txt`,
      size: content.length,
    },
  });
const hashOf = (content: string) => createHash('sha256').update(content).digest('hex');

describe('sources', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Sources Test Agency', kind: 'agency' },
    });
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Sources test case' } }))
      .id;
    const matter = await payload.create({
      collection: 'matters',
      data: {
        reference: 'SRC-0001',
        title: 'Example',
        kind: 'request',
        body: body.id,
        case: caseId,
      },
    });
    matterId = matter.id;
  });

  it('accepts a valid source', async () => {
    const source = await payload.create({
      collection: 'sources',
      data: { ...valid(), sha256: hash },
    });
    expect(source.occurredAt).toBe('2020-01-02T03:04:00.000Z');
  });

  it('refuses a source with no date, unless the date is unknown', async () => {
    const { occurredAt: _omitted, ...withoutDate } = valid();
    await expect(payload.create({ collection: 'sources', data: withoutDate })).rejects.toThrow(
      /occurred/iu,
    );
    await expect(
      payload.create({ collection: 'sources', data: { ...withoutDate, datePrecision: 'unknown' } }),
    ).resolves.toBeTruthy();
  });

  it('refuses a channel outside the allowed list', async () => {
    await expect(
      payload.create({
        collection: 'sources',
        // @ts-expect-error not an allowed channel: the type checker refuses this too
        data: { ...valid(), channel: 'fax' },
      }),
    ).rejects.toThrow(/channel/iu);
  });

  it('refuses a malformed hash', async () => {
    await expect(
      payload.create({ collection: 'sources', data: { ...valid(), sha256: 'not-a-hash' } }),
    ).rejects.toThrow(/sha256/iu);
  });

  it('accepts a second source with the same hash, as several can share one file', async () => {
    await expect(
      payload.create({ collection: 'sources', data: { ...valid(), sha256: hash } }),
    ).resolves.toBeTruthy();
  });

  describe('with a stored file', () => {
    it('takes its hash from the file, and follows it when the file is replaced', async () => {
      const first = await upload('source-file-one');
      const source = await payload.create({
        collection: 'sources',
        data: { ...valid(), file: first.id },
      });
      expect(source.sha256).toBe(hashOf('source-file-one'));

      const second = await upload('source-file-two');
      const updated = await payload.update({
        collection: 'sources',
        id: source.id,
        data: { file: second.id },
      });
      expect(updated.sha256).toBe(hashOf('source-file-two'));
    });

    it("refuses a typed hash that doesn't match the file", async () => {
      const media = await upload('source-file-three');
      await expect(
        payload.create({
          collection: 'sources',
          data: { ...valid(), file: media.id, sha256: 'b'.repeat(64) },
        }),
      ).rejects.toThrow(/sha256/iu);
    });
  });
});
