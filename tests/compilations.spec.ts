import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { testPayload } from './helpers/payload'

let payload: Payload
let actId: number

const compilation = async (of: number, label: string, asAt: string) =>
  payload.create({
    collection: 'compilations',
    data: { asAt, authority: of, label, url: 'https://example.com/act/compilation' },
  })

describe('compilations', () => {
  beforeAll(async () => {
    payload = await testPayload()
    actId = (
      await payload.create({
        collection: 'authorities',
        data: { citation: 'Compilations Test Act 2000', kind: 'legislation' },
      })
    ).id
  })

  it('records a compilation of an authority with its date and link', async () => {
    const created = await compilation(actId, 'Compilation No. 1', '2020-01-01T00:00:00.000Z')
    expect(created).toMatchObject({
      label: 'Compilation No. 1',
      url: 'https://example.com/act/compilation',
    })
  })

  it('needs a link', async () => {
    await expect(
      payload.create({
        collection: 'compilations',
        data: { asAt: '2020-01-01T00:00:00.000Z', authority: actId, label: 'No link', url: '' },
      }),
    ).rejects.toThrow(/Link/u)
  })

  it('lists recorded compilations on the authority, newest first', async () => {
    await compilation(actId, 'Compilation No. 2', '2021-01-01T00:00:00.000Z')
    const found = await payload.findByID({ collection: 'authorities', id: actId, depth: 1 })
    const labels = found.compilations?.docs?.map((doc) =>
      typeof doc === 'object' ? doc.label : doc,
    )
    expect(labels?.slice(0, 2)).toStrictEqual(['Compilation No. 2', 'Compilation No. 1'])
  })
})
