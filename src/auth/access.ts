import { createRemoteJWKSet, jwtVerify } from 'jose'
import type { JWTPayload, JWTVerifyGetKey } from 'jose'

export type AccessOptions = { audience: string; issuer: string; keys: JWTVerifyGetKey }

let remoteKeys: { issuer: string; keys: JWTVerifyGetKey } | undefined

/** Cloudflare Access settings from the environment, or nothing when they are not set. */
export const accessFromEnv = (): AccessOptions | undefined => {
  const team = process.env['ACCESS_TEAM_DOMAIN']
  const audience = process.env['ACCESS_AUD']
  if (!team || !audience) return undefined
  const issuer = `https://${team}`
  if (remoteKeys?.issuer !== issuer) {
    remoteKeys = { issuer, keys: createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`)) }
  }
  return { audience, issuer, keys: remoteKeys.keys }
}

/**
 * Checks the token Cloudflare Access adds to every request it lets through.
 *
 * Returns its claims when it checks out against the team's published keys, issuer and the app's
 * audience; `null` when a token was sent but is not valid; `undefined` when there is no token, or
 * Access is not configured, so there is nothing to check.
 */
export const verifyAccess = async (
  headers: Headers,
  access: AccessOptions | undefined = accessFromEnv(),
): Promise<JWTPayload | null | undefined> => {
  const assertion = headers.get('cf-access-jwt-assertion')
  if (!assertion || !access) return undefined
  return jwtVerify(assertion, access.keys, { audience: access.audience, issuer: access.issuer })
    .then(({ payload }) => payload)
    .catch(() => null)
}

/** The person a verified token names, lower-cased as Payload stores emails. Service tokens name none. */
export const accessEmail = (claims: JWTPayload | null | undefined): string | undefined =>
  typeof claims?.['email'] === 'string' && claims['email']
    ? claims['email'].toLowerCase()
    : undefined
