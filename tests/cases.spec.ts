import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { testPayload } from './helpers/payload'

let payload: Payload

describe('cases', () => {
  beforeAll(async () => {
    payload = await testPayload()
  })

  it('accepts a valid case', async () => {
    const created = await payload.create({ collection: 'cases', data: { name: 'Example case' } })
    expect(created.name).toBe('Example case')
  })

  it('refuses a duplicate name', async () => {
    await expect(
      payload.create({ collection: 'cases', data: { name: 'Example case' } }),
    ).rejects.toThrow(/name/i)
  })
})
