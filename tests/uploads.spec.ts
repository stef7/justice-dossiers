import { createHash } from 'node:crypto';

import type { Payload } from 'payload';

import { REST_PUT } from '@payloadcms/next/routes';
import { beforeAll, describe, expect, it } from 'vitest';

import config from '@/payload.config';
import { grantLifetimeSeconds, signGrant } from '@/uploads/grant';
import type { UploadGrant } from '@/uploads/grant';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseA: number;
let caseB: number;
let userId: number;
const put = REST_PUT(config);

const hashOf = (content: string) => createHash('sha256').update(content).digest('hex');

const grantFor = (content: string, overrides: Partial<UploadGrant> = {}) => ({
  alt: content,
  cases: [caseA],
  expires: Math.floor(Date.now() / 1000) + grantLifetimeSeconds,
  filename: `${content}.txt`,
  mimeType: 'text/plain',
  sha256: hashOf(content),
  size: Buffer.byteLength(content),
  user: userId,
  ...overrides,
});

/** Send a file to an upload link, the way `curl -X PUT --data-binary` does. */
const send = async (token: string, content: string) => {
  const response = await put(
    new Request(`http://localhost/api/uploads/${token}`, {
      body: content,
      headers: { 'Content-Type': 'text/plain' },
      method: 'PUT',
    }),
    { params: Promise.resolve({ slug: ['uploads', token] }) },
  );
  return { body: await response.json<Record<string, unknown>>(), status: response.status };
};

const upload = async (content: string, overrides: Partial<UploadGrant> = {}, sent = content) =>
  send(await signGrant(grantFor(content, overrides), payload.secret), sent);

describe('upload links', () => {
  beforeAll(async () => {
    payload = await testPayload();
    // The first account is the owner, who sees every case; the person below must not be.
    await payload.create({
      collection: 'users',
      data: { email: 'uploads-owner@example.com', password: 'a-long-test-password' },
    });
    caseA = (await payload.create({ collection: 'cases', data: { name: 'Uploads case A' } })).id;
    caseB = (await payload.create({ collection: 'cases', data: { name: 'Uploads case B' } })).id;
    userId = (
      await payload.create({
        collection: 'users',
        data: {
          cases: [{ case: caseA }],
          email: 'uploads@example.com',
          password: 'a-long-test-password',
        },
      })
    ).id;
  });

  it('stores the file as the person the link was made for', async () => {
    const result = await upload('uploaded-by-link');
    expect(result.status).toBe(201);
    expect(result.body['sha256']).toBe(hashOf('uploaded-by-link'));
    const media = await payload.findByID({ collection: 'media', id: Number(result.body['id']) });
    expect(media.alt).toBe('uploaded-by-link');
    expect(media.case).toStrictEqual([expect.objectContaining({ id: caseA })]);
  });

  it('answers a forged, altered or expired link with a bare 404', async () => {
    const forged = await signGrant(grantFor('link-forged'), 'not-the-secret');
    expect((await send(forged, 'link-forged')).status).toBe(404);

    const [, signature] = (await signGrant(grantFor('link-altered'), payload.secret)).split('.');
    const altered = Buffer.from(JSON.stringify(grantFor('link-altered', { cases: [caseB] })));
    expect(
      (await send(`${altered.toString('base64url')}.${signature}`, 'link-altered')).status,
    ).toBe(404);

    const expired = await upload('link-expired', { expires: Math.floor(Date.now() / 1000) - 1 });
    expect(expired.status).toBe(404);
  });

  it('refuses a file of another size or with another hash', async () => {
    const shorter = await upload('link-size', {}, 'link-siz');
    expect(shorter.status).toBe(400);
    const swapped = await upload('link-hash-1', {}, 'link-hash-2');
    expect(swapped.status).toBe(400);
    expect(swapped.body['error']).toMatch(/SHA-256/u);
  });

  it('works once: the same file a second time is refused as a duplicate', async () => {
    const token = await signGrant(grantFor('link-once'), payload.secret);
    expect((await send(token, 'link-once')).status).toBe(201);
    const again = await send(token, 'link-once');
    expect(again.status).toBe(409);
    expect(JSON.stringify(again.body)).toMatch(/already uploaded/iu);
  });

  it("refuses a case the person can't see, even with a validly signed link", async () => {
    const result = await upload('link-other-case', { cases: [caseB] });
    expect(result.status).toBe(409);
    expect(JSON.stringify(result.body)).toMatch(/case/u);
  });
});
