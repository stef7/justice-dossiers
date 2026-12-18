import type { Payload } from 'payload';

import { beforeAll, describe, expect, it } from 'vitest';

import { accessStrategy } from '@/auth/accessStrategy';

import { fakeAccess } from './helpers/access';
import { testPayload } from './helpers/payload';

let payload: Payload;
let signIn: (assertion?: string) => Promise<unknown>;
let sign: Awaited<ReturnType<typeof fakeAccess>>['sign'];

describe('signing in through Cloudflare Access', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const fake = await fakeAccess();
    sign = fake.sign;
    const strategy = accessStrategy(() => fake.access);
    signIn = async (assertion) => {
      const headers = new Headers(assertion ? { 'Cf-Access-Jwt-Assertion': assertion } : {});
      const { user } = await strategy.authenticate({ canSetHeaders: false, headers, payload });
      return user;
    };
    await payload.create({
      collection: 'users',
      data: { email: 'signed-in@example.com', password: 'a-long-test-password' },
    });
  });

  it('signs in the account with the email Access vouched for', async () => {
    const user = await signIn(await sign({ email: 'Signed-In@example.com' }));
    expect(user).toMatchObject({ collection: 'users', email: 'signed-in@example.com' });
  });

  it('lets nobody in who has no account, even past Access', async () => {
    await expect(signIn(await sign({ email: 'stranger@example.com' }))).resolves.toBeNull();
  });

  it('ignores a token Access did not sign', async () => {
    const token = await sign({ email: 'signed-in@example.com' }, { foreign: true });
    await expect(signIn(token)).resolves.toBeNull();
  });

  it('ignores a token meant for another application', async () => {
    const token = await sign({ email: 'signed-in@example.com' }, { audience: 'other' });
    await expect(signIn(token)).resolves.toBeNull();
  });

  it('signs in nobody for a service token, which names no person', async () => {
    await expect(signIn(await sign({ common_name: 'service.example' }))).resolves.toBeNull();
  });

  it('signs in nobody without a token', async () => {
    await expect(signIn()).resolves.toBeNull();
  });
});
