import { describe, expect, it } from 'vitest';

import { signGrant, verifyGrant } from '@/uploads/grant';
import type { UploadGrant } from '@/uploads/grant';

const secret = 'grant-test-secret';
const grant = (overrides: Partial<UploadGrant> = {}) => ({
  alt: 'Example letter',
  cases: [1, 2],
  expires: Math.floor(Date.now() / 1000) + 60,
  filename: 'letter.pdf',
  mimeType: 'application/pdf',
  sha256: 'a'.repeat(64),
  size: 1234,
  user: 7,
  ...overrides,
});

describe('upload grants', () => {
  it('reads back what was signed', async () => {
    const signed = grant();
    await expect(verifyGrant(await signGrant(signed, secret), secret)).resolves.toStrictEqual(
      signed,
    );
  });

  it('refuses an expired grant', async () => {
    const token = await signGrant(grant({ expires: Math.floor(Date.now() / 1000) - 1 }), secret);
    await expect(verifyGrant(token, secret)).resolves.toBeUndefined();
  });

  it('refuses a grant signed with another secret', async () => {
    await expect(
      verifyGrant(await signGrant(grant(), 'other-secret'), secret),
    ).resolves.toBeUndefined();
  });

  it('refuses a grant whose contents were changed', async () => {
    const [, signature] = (await signGrant(grant(), secret)).split('.');
    const body = Buffer.from(JSON.stringify(grant({ size: 99 }))).toString('base64url');
    await expect(verifyGrant(`${body}.${signature}`, secret)).resolves.toBeUndefined();
  });

  it('refuses tokens that are not grants at all', async () => {
    for (const token of ['', 'abc', 'a.b.c', 'not base64.!!', '.', 'abc.a', 'a.abc']) {
      await expect(verifyGrant(token, secret)).resolves.toBeUndefined();
    }
  });
});
