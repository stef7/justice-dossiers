import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { testPayload } from './helpers/payload'

let payload: Payload
let matterId: number
let sourceId: number
let caseId: number

describe('deadlines', () => {
  beforeAll(async () => {
    payload = await testPayload()
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Deadlines Test Agency', kind: 'agency' },
    })
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Deadlines test case' } }))
      .id
    const matter = await payload.create({
      collection: 'matters',
      data: {
        reference: 'DL-0001',
        title: 'Example',
        kind: 'request',
        body: body.id,
        case: caseId,
      },
    })
    const source = await payload.create({
      collection: 'sources',
      data: {
        title: 'Example notice',
        matter: [matter.id],
        case: caseId,
        occurredAt: '2020-01-02T00:00:00.000Z',
        direction: 'received',
        channel: 'email',
      },
    })
    matterId = matter.id
    sourceId = source.id
  })

  it('accepts a valid deadline and lets a source meet it', async () => {
    const deadline = await payload.create({
      collection: 'deadlines',
      data: {
        summary: 'Respond to notice',
        matter: [matterId],
        case: caseId,
        owedBy: 'me',
        setBy: sourceId,
        setOn: '2020-01-02T00:00:00.000Z',
        dueOn: '2020-01-30T00:00:00.000Z',
      },
    })
    expect(deadline.metBy ?? null).toBeNull()

    const met = await payload.update({
      collection: 'deadlines',
      id: deadline.id,
      data: { metBy: sourceId },
    })
    expect(met.metBy).toMatchObject({ id: sourceId })
  })

  it('refuses a due date before the date it was set', async () => {
    await expect(
      payload.create({
        collection: 'deadlines',
        data: {
          summary: 'Impossible',
          matter: [matterId],
          case: caseId,
          owedBy: 'body',
          setBy: sourceId,
          setOn: '2020-02-01T00:00:00.000Z',
          dueOn: '2020-01-01T00:00:00.000Z',
        },
      }),
    ).rejects.toThrow(/due/i)
  })

  it('refuses a deadline with no source that set it', async () => {
    await expect(
      // @ts-expect-error setBy is required: the type checker refuses this too
      payload.create({
        collection: 'deadlines',
        data: {
          summary: 'Unsourced',
          matter: [matterId],
          case: caseId,
          owedBy: 'me',
          setOn: '2020-01-02T00:00:00.000Z',
          dueOn: '2020-01-30T00:00:00.000Z',
        },
      }),
    ).rejects.toThrow(/set ?by/i)
  })
})
