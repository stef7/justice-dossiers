import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { containsProtected, protectEntries, wordsOf } from '@/guards/pseudonym'

import { testPayload } from './helpers/payload'

let payload: Payload
let guarded: number
let open: number
let matterId: number
let openMatter: number

const source = (caseId: number, matter: number, data: Record<string, unknown>) =>
  payload.create({
    collection: 'sources',
    data: {
      title: 'Pseudonym test',
      matter: [matter],
      case: caseId,
      occurredAt: '2020-01-02T01:00:00.000Z',
      direction: 'received',
      channel: 'email',
      ...data,
    } as never,
  })

describe('protected words in a pseudonymous case', () => {
  beforeAll(async () => {
    payload = await testPayload()
    guarded = (
      await payload.create({
        collection: 'cases',
        data: {
          name: 'Pseudonym case',
          pseudonymous: true,
          pseudonym: 'Q R',
          protectWords: ['Jane Citizen', 'jane@example.com'],
        } as never,
      })
    ).id
    open = (await payload.create({ collection: 'cases', data: { name: 'Pseudonym open case' } })).id
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Pseudonym Test Agency', kind: 'agency' },
    })
    const matter = (reference: string, caseId: number) =>
      payload.create({
        collection: 'matters',
        data: { reference, title: reference, kind: 'request', body: body.id, case: caseId },
      })
    matterId = (await matter('PSE-0001', guarded)).id
    openMatter = (await matter('PSE-0002', open)).id
  })

  it('matches whole runs of words, whatever their case, accents or punctuation', () => {
    const stored = protectEntries('secret', ['Jane Citizen', 'jane@example.com'])
    expect(wordsOf('Ms JANE  citizen, FOI')).toEqual(['ms', 'jane', 'citizen', 'foi'])
    expect(containsProtected('secret', stored, 'Reply to Jane Citizen.')).toBe(true)
    expect(containsProtected('secret', stored, 'Write to Jane@Example.com today')).toBe(true)
    expect(containsProtected('secret', stored, 'Jane wrote to a citizen')).toBe(false)
    expect(containsProtected('other secret', stored, 'Jane Citizen')).toBe(false)
  })

  it('keeps only hashes of the protected words, never the words', async () => {
    const owner = await payload.create({
      collection: 'users',
      data: {
        email: 'pseudonym-owner@example.com',
        password: 'a-long-test-password',
        allCases: true,
      },
    })
    const read = await payload.findByID({
      collection: 'cases',
      id: guarded,
      overrideAccess: false,
      user: { ...owner, collection: 'users' },
    })
    expect(read).toMatchObject({ protectedWordCount: 2 })
    expect(read).not.toHaveProperty('protectWords')
    expect(read).not.toHaveProperty('protectedWordHashes')
    const raw = await payload.db.findOne({
      collection: 'cases',
      where: { id: { equals: guarded } },
    })
    expect(JSON.stringify(raw)).not.toMatch(/citizen|example/i)
    expect((raw as unknown as { protectedWordHashes: string[] }).protectedWordHashes).toHaveLength(
      2,
    )
    const versions = await payload.findVersions({
      collection: 'cases',
      where: { parent: { equals: guarded } },
    })
    expect(JSON.stringify(versions.docs)).not.toMatch(/citizen|example/i)
  })

  it('refuses a record in the case that contains a protected word', async () => {
    await expect(source(guarded, matterId, { title: 'Letter from Jane Citizen' })).rejects.toThrow(
      /title/,
    )
    await expect(
      source(guarded, matterId, { summary: 'Sent from JANE@EXAMPLE.COM' }),
    ).rejects.toThrow(/summary/)
    await expect(
      payload.create({ collection: 'people', data: { name: 'Jane Citizen', case: [guarded] } }),
    ).rejects.toThrow(/name/)
    await expect(source(guarded, matterId, { title: 'Letter from Q R' })).resolves.toBeTruthy()
  })

  it('leaves other cases alone', async () => {
    await expect(
      source(open, openMatter, { title: 'Letter from Jane Citizen' }),
    ).resolves.toBeTruthy()
  })

  it("checks the case's own name, adds new words, and lets only an owner forget them", async () => {
    await expect(
      payload.update({ collection: 'cases', id: guarded, data: { summary: 'About Jane Citizen' } }),
    ).rejects.toThrow(/summary/)
    const added = await payload.update({
      collection: 'cases',
      id: guarded,
      data: { protectWords: ['@janec'] } as never,
    })
    expect(added).toMatchObject({ protectedWordCount: 3 })
    const user = await payload.create({
      collection: 'users',
      data: {
        email: 'pseudonym-user@example.com',
        password: 'a-long-test-password',
        cases: [{ case: guarded }],
      },
    })
    const tried = await payload.update({
      collection: 'cases',
      id: guarded,
      data: { forgetProtectedWords: true } as never,
      overrideAccess: false,
      user: { ...user, collection: 'users' },
    })
    expect(tried).toMatchObject({ protectedWordCount: 3 })
    const forgot = await payload.update({
      collection: 'cases',
      id: guarded,
      data: { forgetProtectedWords: true } as never,
    })
    expect(forgot).toMatchObject({ protectedWordCount: 0 })
  })
})
