import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { testPayload } from './helpers/payload'

type AsUser = { overrideAccess: false; user: Record<string, unknown> & { collection: 'users' } }

let payload: Payload
let caseA: number
let caseB: number
let caseC: number
let inA: AsUser
let inC: AsUser

const file = (name: string) => ({
  data: Buffer.from(name),
  mimetype: 'text/plain',
  name: `${name}.txt`,
  size: name.length,
})

const collaborator = async (email: string, caseId: number): Promise<AsUser> => {
  const user = await payload.create({
    collection: 'users',
    data: { cases: [{ case: caseId }], email, password: 'a-long-test-password' },
  })
  return { overrideAccess: false, user: { ...user, collection: 'users' } }
}

const visibleAlts = async (as: AsUser) =>
  (await payload.find({ collection: 'media', ...as })).docs.map((doc) => doc.alt)

describe('files', () => {
  beforeAll(async () => {
    payload = await testPayload()
    await payload.create({
      collection: 'users',
      data: { email: 'files-owner@example.com', password: 'a-long-test-password' },
    })
    caseA = (await payload.create({ collection: 'cases', data: { name: 'Files case A' } })).id
    caseB = (await payload.create({ collection: 'cases', data: { name: 'Files case B' } })).id
    caseC = (await payload.create({ collection: 'cases', data: { name: 'Files case C' } })).id
    inA = await collaborator('files-a@example.com', caseA)
    inC = await collaborator('files-c@example.com', caseC)
  })

  it('shows a file to every case it belongs to, and to no other', async () => {
    await payload.create({
      collection: 'media',
      data: { alt: 'Shared by A and C', case: [caseA, caseC] },
      file: file('shared'),
    })
    await payload.create({
      collection: 'media',
      data: { alt: 'Only in B', case: [caseB] },
      file: file('only-b'),
    })

    expect(await visibleAlts(inA)).toContain('Shared by A and C')
    expect(await visibleAlts(inC)).toContain('Shared by A and C')
    expect(await visibleAlts(inA)).not.toContain('Only in B')
    expect(await visibleAlts(inC)).not.toContain('Only in B')
  })

  it('refuses a file that belongs to no case', async () => {
    await expect(
      payload.create({ collection: 'media', data: { alt: 'Orphan' }, file: file('orphan') }),
    ).rejects.toThrow(/case/i)
  })

  it("refuses a collaborator adding a file to a case that isn't theirs", async () => {
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'Sneaky', case: [caseA, caseB] },
        file: file('sneaky'),
        ...inA,
      }),
    ).rejects.toThrow(/case/i)
  })
})
