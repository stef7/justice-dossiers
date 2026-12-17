import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import type { JWTPayload } from 'jose';

import type { AccessOptions } from '@/auth/access';

const issuer = 'https://team.example.com';
const audience = 'test-audience';

/**
 * A stand-in for Cloudflare Access: its settings, and a way to sign tokens as Access would.
 * `foreign` signs with a key Access never published; `audience` names another application.
 */
export const fakeAccess = async () => {
  const own = await generateKeyPair('RS256');
  const other = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(own.publicKey)), alg: 'RS256', kid: 'test' };
  const access: AccessOptions = { audience, issuer, keys: createLocalJWKSet({ keys: [jwk] }) };
  const sign = async (claims: JWTPayload, options: { audience?: string; foreign?: boolean } = {}) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .setIssuer(issuer)
      .setAudience(options.audience ?? audience)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(options.foreign ? other.privateKey : own.privateKey);
  return { access, sign };
};
