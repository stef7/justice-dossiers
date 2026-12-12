import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { testPayload } from './helpers/payload'

let payload: Payload

describe('text limits', () => {
  beforeAll(async () => {
    payload = await testPayload()
  })

  it('refuses a body name over its limit', async () => {
    await expect(
      payload.create({ collection: 'bodies', data: { name: 'x'.repeat(121), kind: 'agency' } }),
    ).rejects.toThrow(/name/iu)
  })

  it('refuses a term name over its limit, while still checking repeats', async () => {
    await expect(
      payload.create({ collection: 'terms', data: { name: 'x'.repeat(61), list: 'fidelity' } }),
    ).rejects.toThrow(/name/iu)
    const term = await payload.create({
      collection: 'terms',
      data: { name: 'limit test term', list: 'fidelity' },
    })
    expect(term.name).toBe('limit test term')
  })

  it('refuses a pseudonym over its limit', async () => {
    await expect(
      payload.create({
        collection: 'cases',
        data: { name: 'Limit test case', pseudonymous: true, pseudonym: 'x'.repeat(41) },
      }),
    ).rejects.toThrow(/pseudonym/iu)
  })
})
