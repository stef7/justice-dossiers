import type { MCPAccessSettings } from '@payloadcms/plugin-mcp'
import type { Payload, PayloadRequest } from 'payload'

import { createLocalJWKSet, exportJWK, generateKeyPair, type JWTPayload, SignJWT } from 'jose'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { type AccessOptions, accessAuth } from '@/connector/accessAuth'

import { testPayload } from './helpers/payload'

let payload: Payload
let access: AccessOptions
let sign: (
  claims: JWTPayload,
  options?: { audience?: string; foreign?: boolean },
) => Promise<string>

const issuer = 'https://team.example.com'
const audience = 'test-audience'
const fallback = { fallback: true }

const run = async (assertion?: string) => {
  const getDefault = vi.fn<() => Promise<MCPAccessSettings>>(
    async () => fallback as unknown as MCPAccessSettings,
  )
  const headers = new Headers(assertion ? { 'Cf-Access-Jwt-Assertion': assertion } : {})
  const result = await accessAuth(() => access)({ headers, payload } as PayloadRequest, getDefault)
  return { getDefault, result: result as unknown as Record<string, unknown> }
}

describe('connector through Cloudflare Access', () => {
  beforeAll(async () => {
    payload = await testPayload()
    const own = await generateKeyPair('RS256')
    const other = await generateKeyPair('RS256')
    const jwk = { ...(await exportJWK(own.publicKey)), alg: 'RS256', kid: 'test' }
    access = { audience, issuer, keys: createLocalJWKSet({ keys: [jwk] }) }
    sign = (claims, options = {}) =>
      new SignJWT(claims)
        .setProtectedHeader({ alg: 'RS256', kid: 'test' })
        .setIssuer(issuer)
        .setAudience(options.audience ?? audience)
        .setIssuedAt()
        .setExpirationTime('5m')
        .sign(options.foreign ? other.privateKey : own.privateKey)

    const withKey = await payload.create({
      collection: 'users',
      data: { email: 'access-with-key@example.com', password: 'a-long-test-password' },
    })
    await payload.create({
      collection: 'payload-mcp-api-keys',
      data: {
        apiKey: 'test-access-key-000000000000000000',
        bodies: { find: true },
        enableAPIKey: true,
        user: withKey.id,
      },
    })
    await payload.create({
      collection: 'users',
      data: { email: 'access-no-key@example.com', password: 'a-long-test-password' },
    })
  })

  it('acts as the person Access signed in, with their key’s permissions', async () => {
    const { getDefault, result } = await run(await sign({ email: 'access-with-key@example.com' }))
    expect(getDefault).not.toHaveBeenCalled()
    expect(result.bodies).toMatchObject({ find: true })
    expect(result.user).toMatchObject({
      collection: 'users',
      email: 'access-with-key@example.com',
    })
  })

  it('falls back to an ordinary key when Access sent no token', async () => {
    const { getDefault, result } = await run()
    expect(getDefault).toHaveBeenCalled()
    expect(result).toBe(fallback)
  })

  it('falls back to an ordinary key for a service token, which names no person', async () => {
    const { getDefault } = await run(await sign({ common_name: 'service.example' }))
    expect(getDefault).toHaveBeenCalled()
  })

  it('refuses a token Access did not sign', async () => {
    const token = await sign({ email: 'access-with-key@example.com' }, { foreign: true })
    await expect(run(token)).rejects.toThrow(/unauthorized/i)
  })

  it('refuses a token meant for another application', async () => {
    const token = await sign({ email: 'access-with-key@example.com' }, { audience: 'other' })
    await expect(run(token)).rejects.toThrow(/unauthorized/i)
  })

  it('refuses a person whose account has no connector key', async () => {
    const token = await sign({ email: 'access-no-key@example.com' })
    await expect(run(token)).rejects.toThrow(/unauthorized/i)
  })

  it('refuses a person with no account', async () => {
    const token = await sign({ email: 'stranger@example.com' })
    await expect(run(token)).rejects.toThrow(/unauthorized/i)
  })
})
