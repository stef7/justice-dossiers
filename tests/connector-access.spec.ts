import type { MCPAccessSettings } from '@payloadcms/plugin-mcp'
import type { Payload, PayloadRequest } from 'payload'

import crypto from 'crypto'
import { UnauthorizedError } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { accessAuth } from '@/connector/accessAuth'

import { fakeAccess } from './helpers/access'
import { testPayload } from './helpers/payload'

let payload: Payload
let sign: Awaited<ReturnType<typeof fakeAccess>>['sign']
let connect: (headers: Record<string, string>) => Promise<Record<string, unknown>>

const ownKey = 'test-own-key-0000000000000000000000'
const othersKey = 'test-others-key-000000000000000000'

/** Finds a key record by its key, the way the connector plugin's own resolver does. */
const keyLookup = (req: PayloadRequest) => async (key?: null | string) => {
  const raw = key ?? req.headers.get('authorization')?.replace(/^Bearer /, '') ?? null
  if (!raw) throw new UnauthorizedError()
  const index = crypto.createHmac('sha256', payload.secret).update(raw).digest('hex')
  const { docs } = await payload.find({
    collection: 'payload-mcp-api-keys',
    depth: 1,
    where: { apiKeyIndex: { equals: index } },
  })
  if (!docs[0]) throw new UnauthorizedError()
  return docs[0] as unknown as MCPAccessSettings
}

const signedIn = async (email = 'Connector-Me@example.com') => ({
  'cf-access-jwt-assertion': await sign({ email }),
})

describe('connector through Cloudflare Access', () => {
  beforeAll(async () => {
    payload = await testPayload()
    const fake = await fakeAccess()
    sign = fake.sign
    connect = async (headers) => {
      const req = { headers: new Headers(headers), payload } as PayloadRequest
      return (await accessAuth(() => fake.access)(req, keyLookup(req))) as unknown as Record<
        string,
        unknown
      >
    }

    const me = await payload.create({
      collection: 'users',
      data: { email: 'connector-me@example.com', password: 'a-long-test-password' },
    })
    const other = await payload.create({
      collection: 'users',
      data: { email: 'connector-other@example.com', password: 'a-long-test-password' },
    })
    for (const [user, apiKey] of [
      [me.id, ownKey],
      [other.id, othersKey],
    ] as const) {
      await payload.create({
        collection: 'payload-mcp-api-keys',
        data: { apiKey, bodies: { find: true }, enableAPIKey: true, user },
      })
    }
  })

  it('acts as the person Access signed in, with the permissions of the key they sent', async () => {
    const result = await connect({ ...(await signedIn()), 'x-api-key': ownKey })
    expect(result.bodies).toMatchObject({ find: true })
    expect(result.user).toMatchObject({ email: 'connector-me@example.com' })
  })

  it('refuses a signed-in person who sent no key, without asking them to sign in again', async () => {
    await expect(connect(await signedIn())).rejects.toMatchObject({ status: 403 })
  })

  it('refuses a key that is not a current connector key', async () => {
    await expect(
      connect({ ...(await signedIn()), 'x-api-key': 'not-a-key' }),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('refuses someone else’s key', async () => {
    await expect(connect({ ...(await signedIn()), 'x-api-key': othersKey })).rejects.toMatchObject({
      status: 403,
      message: expect.stringMatching(/another account/),
    })
  })

  it('lets a service token, which names no person, act through its key', async () => {
    const token = await sign({ common_name: 'service.example' })
    const result = await connect({ 'cf-access-jwt-assertion': token, 'x-api-key': ownKey })
    expect(result.user).toMatchObject({ email: 'connector-me@example.com' })
  })

  it('refuses a token Access did not sign', async () => {
    const token = await sign({ email: 'connector-me@example.com' }, { foreign: true })
    await expect(
      connect({ 'cf-access-jwt-assertion': token, 'x-api-key': ownKey }),
    ).rejects.toThrow(/unauthorized/i)
  })

  it('refuses a token meant for another application', async () => {
    const token = await sign({ email: 'connector-me@example.com' }, { audience: 'other' })
    await expect(
      connect({ 'cf-access-jwt-assertion': token, 'x-api-key': ownKey }),
    ).rejects.toThrow(/unauthorized/i)
  })

  it('without Access, takes the key from x-api-key or a Bearer header', async () => {
    expect((await connect({ 'x-api-key': ownKey })).user).toMatchObject({
      email: 'connector-me@example.com',
    })
    expect((await connect({ authorization: `Bearer ${ownKey}` })).user).toMatchObject({
      email: 'connector-me@example.com',
    })
  })
})
