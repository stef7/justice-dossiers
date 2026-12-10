import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { testPayload } from './helpers/payload'

let payload: Payload
let bodyId: number

describe('matters', () => {
  beforeAll(async () => {
    payload = await testPayload()
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Matters Test Agency', kind: 'agency' },
    })
    bodyId = body.id
  })

  it('accepts a valid matter, and one that arises from it', async () => {
    const request = await payload.create({
      collection: 'matters',
      data: { reference: 'REQ-0001', title: 'Example request', kind: 'request', body: bodyId },
    })
    const review = await payload.create({
      collection: 'matters',
      data: {
        reference: 'REV-0001',
        title: 'Review of example request',
        kind: 'review',
        body: bodyId,
        parent: request.id,
      },
    })
    expect(review.parent).toMatchObject({ id: request.id })
  })

  it('refuses a matter with no body', async () => {
    await expect(
      // @ts-expect-error body is required: the type checker refuses this too
      payload.create({
        collection: 'matters',
        data: { reference: 'REQ-0002', title: 'No body', kind: 'request' },
      }),
    ).rejects.toThrow(/body/i)
  })

  it('refuses a link to a body that does not exist', async () => {
    await expect(
      payload.create({
        collection: 'matters',
        data: { reference: 'REQ-0003', title: 'Bad link', kind: 'request', body: 999_999 },
      }),
    ).rejects.toThrow(/body/i)
  })

  it('refuses a duplicate reference', async () => {
    await expect(
      payload.create({
        collection: 'matters',
        data: { reference: 'REQ-0001', title: 'Duplicate', kind: 'request', body: bodyId },
      }),
    ).rejects.toThrow(/reference/i)
  })
})
