import type { Payload } from 'payload'

import { REST_GET, REST_POST } from '@payloadcms/next/routes'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

import { testPayload } from './helpers/payload'

let payload: Payload
const key = 'test-connector-key-0000000000000000'
const post = REST_POST(config)

/** Call the connector the way an assistant does: one JSON-RPC request over HTTP. */
const call = async (method: string, params: object, apiKey: string | null = key) => {
  const response = await post(
    new Request('http://localhost/api/mcp', {
      body: JSON.stringify({ id: 1, jsonrpc: '2.0', method, params }),
      headers: {
        Accept: 'application/json, text/event-stream',
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      method: 'POST',
    }),
    { params: Promise.resolve({ slug: ['mcp'] }) },
  )
  const text = await response.text()
  const json = text.match(/^data: (.*)$/m)?.[1] ?? text
  return { body: json ? JSON.parse(json) : null, status: response.status }
}

const tool = (name: string, args: object) => call('tools/call', { arguments: args, name })
const text = (result: Awaited<ReturnType<typeof call>>): string =>
  result.body?.result?.content?.[0]?.text ?? JSON.stringify(result.body)

describe('connector', () => {
  beforeAll(async () => {
    payload = await testPayload()
    const user = await payload.create({
      collection: 'users',
      data: { allCases: true, email: 'connector@example.com', password: 'a-long-test-password' },
    })
    const all = { create: true, find: true, update: true }
    await payload.create({
      collection: 'payload-mcp-api-keys',
      data: {
        apiKey: key,
        authorities: all,
        bodies: all,
        cases: all,
        deadlines: all,
        enableAPIKey: true,
        matters: all,
        media: { find: true, update: true },
        sources: all,
        user: user.id,
      },
    })
  })

  it('refuses a request with no key', async () => {
    const result = await call('tools/list', {}, null)
    expect(result.status).toBe(401)
  })

  it('offers find, create and update for records, and never delete', async () => {
    const result = await call('tools/list', {})
    const names: string[] = result.body.result.tools.map((t: { name: string }) => t.name)
    expect(names).toEqual(expect.arrayContaining(['findBodies', 'createBodies', 'updateBodies']))
    expect(names).toContain('findHistory')
    expect(names.filter((name) => /delete/i.test(name))).toEqual([])
  })

  it('marks finding tools read-only and creating or updating tools as writes', async () => {
    const result = await call('tools/list', {})
    const hints = Object.fromEntries(
      result.body.result.tools.map((t: { annotations?: object; name: string }) => [
        t.name,
        t.annotations,
      ]),
    )
    for (const name of ['findBodies', 'findHistory']) {
      expect(hints[name]).toMatchObject({ destructiveHint: false, readOnlyHint: true })
    }
    for (const name of ['createBodies', 'updateBodies']) {
      expect(hints[name]).toMatchObject({ destructiveHint: false, readOnlyHint: false })
    }
  })

  it('creates a valid record', async () => {
    const result = await tool('createBodies', { kind: 'agency', name: 'Connector Test Agency' })
    expect(text(result)).toMatch(/Connector Test Agency/)
    const found = await payload.find({
      collection: 'bodies',
      where: { name: { equals: 'Connector Test Agency' } },
    })
    expect(found.totalDocs).toBe(1)
  })

  it('refuses an invalid record, exactly as the admin screen would', async () => {
    const result = await tool('createBodies', { kind: 'club', name: 'Connector Test Club' })
    expect(text(result)).toMatch(/kind|invalid|error/i)
    const found = await payload.find({
      collection: 'bodies',
      where: { name: { equals: 'Connector Test Club' } },
    })
    expect(found.totalDocs).toBe(0)
  })

  it('creates a source with citations, and finds the sources that cite an authority', async () => {
    const created = text(
      await tool('createAuthorities', {
        citation: 'Connector v Test [2000] XYZ 2',
        kind: 'decision',
      }),
    )
    expect(created).toMatch(/Connector v Test/)
    const [authority] = (
      await payload.find({
        collection: 'authorities',
        where: { citation: { equals: 'Connector v Test [2000] XYZ 2' } },
      })
    ).docs
    if (!authority) throw new Error('the connector did not create the authority')
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'agency', name: 'Connector Citations Agency' },
    })
    const caseId = (
      await payload.create({ collection: 'cases', data: { name: 'Connector cites' } })
    ).id
    const matter = await payload.create({
      collection: 'matters',
      data: { body: body.id, case: caseId, kind: 'review', reference: 'CON-CITE', title: 'X' },
    })
    await tool('createSources', {
      case: caseId,
      channel: 'email',
      citations: [{ authority: authority.id, pinpoint: 'para 17' }],
      direction: 'received',
      matter: matter.id,
      occurredAt: '2020-01-02T03:04:00.000Z',
      title: 'Connector citing source',
    })
    const found = text(
      await tool('findSources', {
        where: JSON.stringify({ 'citations.authority': { equals: authority.id } }),
      }),
    )
    expect(found).toMatch(/Connector citing source/)
    expect(found).toMatch(/para 17/)
  })

  it('returns the history of a record', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'regulator', name: 'Connector History Regulator' },
    })
    await payload.update({ collection: 'bodies', data: { shortName: 'CHR' }, id: body.id })
    const result = await tool('findHistory', { id: body.id, type: 'bodies' })
    const history = JSON.parse(text(result))
    expect(history.total).toBe(2)
    expect(history.versions[0].version.shortName).toBe('CHR')
  })

  it('refuses a record type that is not offered', async () => {
    const result = await tool('findHistory', { id: 1, type: 'users' })
    expect(text(result)).toMatch(/invalid|error/i)
  })

  it('keeps a key to the cases of the user it belongs to', async () => {
    const body = await payload.create({
      collection: 'bodies',
      data: { kind: 'agency', name: 'Connector Cases Agency' },
    })
    const mine = await payload.create({ collection: 'cases', data: { name: 'Connector mine' } })
    const other = await payload.create({ collection: 'cases', data: { name: 'Connector other' } })
    const hidden = await payload.create({
      collection: 'matters',
      data: {
        body: body.id,
        case: other.id,
        kind: 'request',
        reference: 'CON-OTHER',
        title: 'Not for this key',
      },
    })
    const user = await payload.create({
      collection: 'users',
      data: {
        cases: [{ case: mine.id }],
        email: 'connector-limited@example.com',
        password: 'a-long-test-password',
      },
    })
    const limitedKey = 'test-connector-limited-key-00000000'
    await payload.create({
      collection: 'payload-mcp-api-keys',
      data: { apiKey: limitedKey, enableAPIKey: true, matters: { find: true }, user: user.id },
    })
    const asLimited = (name: string, args: object) =>
      call('tools/call', { arguments: args, name }, limitedKey)

    expect(text(await asLimited('findMatters', {}))).not.toMatch(/CON-OTHER|Not for this key/)
    const history = JSON.parse(
      text(await asLimited('findHistory', { id: hidden.id, type: 'matters' })),
    )
    expect(history).toEqual({ total: 0, versions: [] })
  })

  it('does not accept a connector key on the ordinary API', async () => {
    const response = await REST_GET(config)(
      new Request('http://localhost/api/bodies', {
        headers: { Authorization: `payload-mcp-api-keys API-Key ${key}` },
      }),
      { params: Promise.resolve({ slug: ['bodies'] }) },
    )
    expect(response.status).toBe(403)
  })
  it('finds and updates files, and never creates or deletes them', async () => {
    const names: string[] = (await call('tools/list', {})).body.result.tools.map(
      (t: { name: string }) => t.name,
    )
    expect(names).toEqual(expect.arrayContaining(['findMedia', 'updateMedia']))
    expect(names).not.toContain('createMedia')
    expect(names).not.toContain('deleteMedia')
  })
})
