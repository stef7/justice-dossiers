import type { MCPAccessSettings } from '@payloadcms/plugin-mcp'
import { type PayloadRequest, UnauthorizedError } from 'payload'

import { type AccessOptions, accessEmail, accessFromEnv, verifyAccess } from '../auth/access'

export type { AccessOptions }

type GetDefault = (overrideApiKey?: null | string) => Promise<MCPAccessSettings>

/**
 * Lets an assistant connect through Cloudflare Access's own sign-in, with no key to paste.
 *
 * Access signs every request it lets through with a token naming the person. When that token
 * checks out, the connector acts as that person's account, with the permissions set on the
 * account's connector key. Without the token (or for a service token, which names no person),
 * it falls back to an ordinary connector key.
 */
export const accessAuth =
  (options: () => AccessOptions | undefined = accessFromEnv) =>
  async (req: PayloadRequest, getDefault: GetDefault) => {
    const claims = await verifyAccess(req.headers, options())
    if (claims === undefined) return getDefault()
    if (claims === null) throw new UnauthorizedError()
    const email = accessEmail(claims)
    if (!email) return getDefault()

    const { docs } = await req.payload.find({
      collection: 'payload-mcp-api-keys',
      depth: 1,
      limit: 1,
      pagination: false,
      where: {
        and: [{ 'user.email': { equals: email } }, { enableAPIKey: { equals: true } }],
      },
    })
    const settings = docs[0]
    const user = settings?.user
    if (!settings || !user || typeof user !== 'object') throw new UnauthorizedError()
    Object.assign(user, { _strategy: 'cloudflare-access', collection: 'users' })
    return settings as unknown as MCPAccessSettings
  }
