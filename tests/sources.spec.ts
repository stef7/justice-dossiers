import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { testPayload } from './helpers/payload'

let payload: Payload
let matterId: number
let caseId: number
const hash = 'a'.repeat(64)

const valid = () => ({
  title: 'Example email',
  matter: matterId,
  case: caseId,
  occurredAt: '2020-01-02T03:04:00.000Z',
  direction: 'received' as const,
  channel: 'email' as const,
})

describe('sources', () => {
  beforeAll(async () => {
    payload = await testPayload()
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Sources Test Agency', kind: 'agency' },
    })
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Sources test case' } })).id
    const matter = await payload.create({
      collection: 'matters',
      data: {
        reference: 'SRC-0001',
        title: 'Example',
        kind: 'request',
        body: body.id,
        case: caseId,
      },
    })
    matterId = matter.id
  })

  it('accepts a valid source', async () => {
    const source = await payload.create({
      collection: 'sources',
      data: { ...valid(), sha256: hash },
    })
    expect(source.occurredAt).toBe('2020-01-02T03:04:00.000Z')
  })

  it('refuses a source with no date', async () => {
    const { occurredAt: _omitted, ...withoutDate } = valid()
    await expect(
      // @ts-expect-error occurredAt is required: the type checker refuses this too
      payload.create({ collection: 'sources', data: withoutDate }),
    ).rejects.toThrow(/occurred/i)
  })

  it('refuses a channel outside the allowed list', async () => {
    await expect(
      payload.create({
        collection: 'sources',
        // @ts-expect-error not an allowed channel: the type checker refuses this too
        data: { ...valid(), channel: 'fax' },
      }),
    ).rejects.toThrow(/channel/i)
  })

  it('refuses a malformed hash', async () => {
    await expect(
      payload.create({ collection: 'sources', data: { ...valid(), sha256: 'not-a-hash' } }),
    ).rejects.toThrow(/sha256/i)
  })

  it('refuses a second source with the same hash', async () => {
    await expect(
      payload.create({ collection: 'sources', data: { ...valid(), sha256: hash } }),
    ).rejects.toThrow(/sha256/i)
  })
})
