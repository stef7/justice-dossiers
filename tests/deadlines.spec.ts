import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { testPayload } from './helpers/payload'

let payload: Payload
let matterId: number
let sourceId: number
let caseId: number
let bodyId: number
let me: number
let stranger: number
let rule: number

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
    bodyId = body.id
    me = (
      await payload.create({ collection: 'people', data: { name: 'Deadlines Me', case: [caseId] } })
    ).id
    const otherCase = (
      await payload.create({ collection: 'cases', data: { name: 'Deadlines other case' } })
    ).id
    stranger = (
      await payload.create({
        collection: 'people',
        data: { name: 'Deadlines Stranger', case: [otherCase] },
      })
    ).id
    rule = (
      await payload.create({
        collection: 'authorities',
        data: { citation: 'Deadlines Test Act 2000', kind: 'legislation' },
      })
    ).id
  })

  const deadline = (data: Record<string, unknown>) =>
    payload.create({
      collection: 'deadlines',
      data: {
        summary: 'Deadline test',
        matter: [matterId],
        case: caseId,
        owedBy: { relationTo: 'bodies', value: bodyId },
        setBy: sourceId,
        setOn: '2020-01-02T00:00:00.000Z',
        dueOn: '2020-01-30T00:00:00.000Z',
        ...data,
      } as never,
    })

  it('accepts a valid deadline and lets a source meet it', async () => {
    const deadline = await payload.create({
      collection: 'deadlines',
      data: {
        summary: 'Respond to notice',
        matter: [matterId],
        case: caseId,
        owedBy: { relationTo: 'people', value: me },
        setBy: sourceId,
        setOn: '2020-01-02T00:00:00.000Z',
        dueOn: '2020-01-30T00:00:00.000Z',
      },
    })
    expect(deadline.metBy ?? null).toBeNull()
    expect(deadline.owedBy).toMatchObject({ relationTo: 'people', value: { id: me } })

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
          owedBy: { relationTo: 'bodies', value: bodyId },
          setBy: sourceId,
          setOn: '2020-02-01T00:00:00.000Z',
          dueOn: '2020-01-01T00:00:00.000Z',
        },
      }),
    ).rejects.toThrow(/due/i)
  })

  it('refuses a deadline with neither a source nor a rule that set it', async () => {
    await expect(deadline({ setBy: undefined, setOn: undefined })).rejects.toThrow(/Set By/)
  })

  it('accepts a deadline set by a cited rule, marked as worked out', async () => {
    const derived = await deadline({
      setBy: undefined,
      setOn: undefined,
      derived: true,
      citations: [{ authority: rule, pinpoint: 's 15(5)' }],
    })
    expect(derived.derived).toBe(true)
    expect(derived.setBy ?? null).toBeNull()
  })

  it('refuses a source that set a deadline without the date it set it', async () => {
    await expect(deadline({ setOn: undefined })).rejects.toThrow(/Set On/)
  })

  it('refuses a deadline nobody owes, or one owed by a person from another case', async () => {
    await expect(deadline({ owedBy: undefined })).rejects.toThrow(/Owed By/)
    await expect(deadline({ owedBy: { relationTo: 'people', value: stranger } })).rejects.toThrow(
      /Owed By/,
    )
  })
})
