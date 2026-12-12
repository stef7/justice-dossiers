import type { Payload } from 'payload'

import type { User } from '@/payload-types'
import { REST_GET } from '@payloadcms/next/routes'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

import { peek } from '@/peek/peek'
import type { PeekFact, PeekRef } from '@/peek/shape'

import { testPayload } from './helpers/payload'

let payload: Payload
let caseId: number
let otherCase: number
let bodyId: number
let matterId: number
let open: number
let secret: number
let core: User
let plain: User
let outsider: User

const viewer = (user?: User) => ({
  payload,
  user: user ? { ...user, collection: 'users' as const } : null,
})

const source = async (title: string, data: Record<string, unknown> = {}) =>
  payload.create({
    collection: 'sources',
    data: {
      title,
      matter: [matterId],
      case: caseId,
      occurredAt: '2020-01-02T01:00:00.000Z',
      datePrecision: 'day',
      direction: 'received',
      channel: 'email',
      ...data,
    },
  })

const user = async (email: string, cases: { case: number; core?: boolean }[]) =>
  payload.create({
    collection: 'users',
    data: { email, password: 'a-long-test-password', cases },
  })

const refsIn = (facts: PeekFact[], label: string): PeekRef[] => {
  const fact = facts.find((item) => item.label === label)
  return fact && 'refs' in fact ? fact.refs : []
}

beforeAll(async () => {
  payload = await testPayload()
  // The first account made becomes an owner, who sees everything: make it first, so the
  // accounts below are ordinary ones.
  await payload.create({
    collection: 'users',
    data: { email: 'peek-owner@example.com', password: 'a-long-test-password' },
  })
  caseId = (await payload.create({ collection: 'cases', data: { name: 'Peek case' } })).id
  otherCase = (await payload.create({ collection: 'cases', data: { name: 'Peek other case' } })).id
  bodyId = (
    await payload.create({
      collection: 'bodies',
      data: { name: 'Peek Test Agency', kind: 'agency', shortName: 'PTA' },
    })
  ).id
  matterId = (
    await payload.create({
      collection: 'matters',
      data: {
        reference: 'PEEK-0001',
        title: 'A peek request',
        kind: 'request',
        status: 'open',
        body: bodyId,
        case: caseId,
      },
    })
  ).id
  open = (
    await source('Peek open', {
      summary: 'Our summary.',
      text: 'The original words, which a peek never sends.',
      from: { relationTo: 'bodies', value: bodyId },
    })
  ).id
  secret = (await source('Peek secret', { audience: 'core' })).id
  core = await user('peek-core@example.com', [{ case: caseId, core: true }])
  plain = await user('peek-plain@example.com', [{ case: caseId }])
  outsider = await user('peek-outsider@example.com', [{ case: otherCase }])
})

describe('peeks at linked records', () => {
  it('shows a matter with its kind, status and body, each body a reference to peek at', async () => {
    const seen = await peek(viewer(plain), 'matters', matterId)
    expect(seen?.ref).toStrictEqual({
      id: matterId,
      label: 'PEEK-0001 · A peek request',
      type: 'matters',
    })
    expect(seen?.kind).toBe('Matter')
    expect(seen?.facts).toContainEqual({ label: 'Kind', text: 'Request' })
    expect(seen?.facts).toContainEqual({ label: 'Status', text: 'Open' })
    expect(refsIn(seen?.facts ?? [], 'Body')).toStrictEqual([
      { id: bodyId, label: 'Peek Test Agency', type: 'bodies' },
    ])
  })

  it('opens a peek on every record a peek refers to', async () => {
    const seen = await peek(viewer(plain), 'sources', open)
    const refs = (seen?.facts ?? []).flatMap((fact) => ('refs' in fact ? fact.refs : []))
    expect(refs.map((ref) => ref.type).toSorted()).toStrictEqual(['bodies', 'matters'])
    for (const ref of refs) {
      expect((await peek(viewer(plain), ref.type, ref.id))?.ref).toStrictEqual(ref)
    }
  })

  it('sends only the fields chosen for a peek, never the original text', async () => {
    const seen = await peek(viewer(plain), 'sources', open)
    expect(seen?.excerpt).toBe('Our summary.')
    expect(JSON.stringify(seen)).not.toContain('original words')
  })

  it('finds nothing for a core record outside the core group, as if it were not there', async () => {
    await expect(peek(viewer(plain), 'sources', secret)).resolves.toBeUndefined()
    await expect(peek(viewer(plain), 'sources', 999999)).resolves.toBeUndefined()
    expect((await peek(viewer(core), 'sources', secret))?.ref.label).toBe('Peek secret')
  })

  it('leaves a hidden record out of the peeks that refer to it', async () => {
    const deadline = await payload.create({
      collection: 'deadlines',
      data: {
        summary: 'Peek decision due',
        matter: [matterId],
        owedBy: { relationTo: 'bodies', value: bodyId },
        dueOn: '2020-02-01T00:00:00.000Z',
        setBy: open,
        setOn: '2020-01-02T00:00:00.000Z',
        metBy: secret,
        case: caseId,
      },
    })
    const plainPeek = await peek(viewer(plain), 'deadlines', deadline.id)
    expect(plainPeek?.facts.map((fact) => fact.label)).not.toContain('Met by')
    expect(JSON.stringify(plainPeek)).not.toContain('Peek secret')
    const corePeek = await peek(viewer(core), 'deadlines', deadline.id)
    expect(refsIn(corePeek?.facts ?? [], 'Met by').map((ref) => ref.label)).toStrictEqual([
      'Peek secret',
    ])
  })

  it('finds nothing in a case the viewer is not on, nor for someone not signed in', async () => {
    await expect(peek(viewer(outsider), 'matters', matterId)).resolves.toBeUndefined()
    await expect(peek(viewer(), 'matters', matterId)).resolves.toBeUndefined()
    await expect(peek(viewer(), 'bodies', bodyId)).resolves.toBeUndefined()
  })

  it('finds nothing for a record in the trash', async () => {
    const gone = await source('Peek trashed')
    await payload.update({
      collection: 'sources',
      id: gone.id,
      data: { deletedAt: new Date().toISOString() },
    })
    await expect(peek(viewer(plain), 'sources', gone.id)).resolves.toBeUndefined()
  })

  it('refuses record types it does not show and ids that are not record numbers', async () => {
    await expect(peek(viewer(core), 'users', core.id)).resolves.toBeUndefined()
    await expect(peek(viewer(core), 'media', 1)).resolves.toBeUndefined()
    await expect(peek(viewer(core), 'matters', '1 or 1=1')).resolves.toBeUndefined()
    await expect(peek(viewer(core), 'matters', -1)).resolves.toBeUndefined()
  })

  it('shows a pseudonymous case by its pseudonym and never sends its protected words', async () => {
    const guarded = await payload.create({
      collection: 'cases',
      data: {
        name: 'Peek pseudonym case',
        pseudonymous: true,
        pseudonym: 'X Y',
        protectWords: ['Peek Protected'],
      },
    })
    const owner = { ...core, allCases: true }
    const seen = await peek(viewer(owner), 'cases', guarded.id)
    expect(seen?.facts).toContainEqual({ label: 'Runs under the pseudonym', text: 'X Y' })
    const sent = JSON.stringify(seen)
    expect(sent).not.toContain('Peek Protected')
    expect(sent).not.toContain('protected')
  })
})

describe('the peek address', () => {
  const get = REST_GET(config)
  const ask = async (path: string, token?: string) =>
    get(
      new Request(`http://localhost/api/peek/${path}`, {
        headers: token ? { Authorization: `JWT ${token}` } : {},
      }),
      { params: Promise.resolve({ slug: ['peek', ...path.split('/')] }) },
    )

  it('answers a signed-in viewer with the peek, and keeps it out of shared caches', async () => {
    const { token } = await payload.login({
      collection: 'users',
      data: { email: 'peek-plain@example.com', password: 'a-long-test-password' },
    })
    const response = await ask(`matters/${matterId}`, token)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    await expect(response.json()).resolves.toMatchObject({
      ref: { label: 'PEEK-0001 · A peek request' },
    })
  })

  it('answers anything hidden, missing or asked for without signing in with the same 404', async () => {
    const { token } = await payload.login({
      collection: 'users',
      data: { email: 'peek-plain@example.com', password: 'a-long-test-password' },
    })
    for (const [path, auth] of [
      [`sources/${secret}`, token],
      ['sources/999999', token],
      ['users/1', token],
      [`matters/${matterId}`, undefined],
    ] as const) {
      const response = await ask(path, auth)
      expect(response.status).toBe(404)
      await expect(response.json()).resolves.toStrictEqual({ error: 'Not found.' })
    }
  })
})
