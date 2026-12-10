import type { MCPAccessSettings } from '@payloadcms/plugin-mcp'
import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose'
import { type PayloadRequest, UnauthorizedError } from 'payload'

type GetDefault = (overrideApiKey?: null | string) => Promise<MCPAccessSettings>

export type AccessOptions = { audience: string; issuer: string; keys: JWTVerifyGetKey }

let remoteKeys: { issuer: string; keys: JWTVerifyGetKey } | undefined

/** Cloudflare Access settings from the environment, or nothing when they are not set. */
const fromEnv = (): AccessOptions | undefined => {
  const team = process.env.ACCESS_TEAM_DOMAIN
  const audience = process.env.ACCESS_AUD
  if (!team || !audience) return undefined
  const issuer = `https://${team}`
  if (remoteKeys?.issuer !== issuer) {
    remoteKeys = { issuer, keys: createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`)) }
  }
  return { audience, issuer, keys: remoteKeys.keys }
}

/**
 * Lets an assistant connect through Cloudflare Access's own sign-in, with no key to paste.
 *
 * Access signs every request it lets through with a token naming the person. When that token
 * checks out, the connector acts as that person's account, with the permissions set on the
 * account's connector key. Without the token (or for a service token, which names no person),
 * it falls back to an ordinary connector key.
 */
export const accessAuth =
  (options: () => AccessOptions | undefined = fromEnv) =>
  async (req: PayloadRequest, getDefault: GetDefault) => {
    const assertion = req.headers.get('cf-access-jwt-assertion')
    const access = options()
    if (!assertion || !access) return getDefault()

    const { payload: claims } = await jwtVerify(assertion, access.keys, {
      audience: access.audience,
      issuer: access.issuer,
    }).catch(() => {
      throw new UnauthorizedError()
    })
    if (typeof claims.email !== 'string') return getDefault()

    const { docs } = await req.payload.find({
      collection: 'payload-mcp-api-keys',
      depth: 1,
      limit: 1,
      pagination: false,
      where: {
        and: [{ 'user.email': { equals: claims.email } }, { enableAPIKey: { equals: true } }],
      },
    })
    const settings = docs[0]
    const user = settings?.user
    if (!settings || !user || typeof user !== 'object') throw new UnauthorizedError()
    Object.assign(user, { _strategy: 'cloudflare-access', collection: 'users' })
    return settings as unknown as MCPAccessSettings
  }
