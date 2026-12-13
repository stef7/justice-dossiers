import type { Field, Payload } from 'payload'
import { createLocalReq, getAccessResults } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { containsProtected, protectEntries, wordsOf } from '@/guards/pseudonym'

import type { Case } from '@/payload-types'

import { testPayload } from './helpers/payload'

let payload: Payload
let guarded: number
let open: number
let matterId: number
let openMatter: number

const source = async (caseId: number, matter: number, data: Record<string, unknown>) =>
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
        },
      })
    ).id
    open = (await payload.create({ collection: 'cases', data: { name: 'Pseudonym open case' } })).id
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Pseudonym Test Agency', kind: 'agency' },
    })
    const matter = async (reference: string, caseId: number) =>
      payload.create({
        collection: 'matters',
        data: { reference, title: reference, kind: 'request', body: body.id, case: caseId },
      })
    matterId = (await matter('PSE-0001', guarded)).id
    openMatter = (await matter('PSE-0002', open)).id
  })

  it('matches whole runs of words, whatever their case, accents or punctuation', () => {
    const stored = protectEntries('secret', ['Jane Citizen', 'jane@example.com'])
    expect(wordsOf('Ms JANE  citizen, FOI')).toStrictEqual(['ms', 'jane', 'citizen', 'foi'])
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
    const raw = await payload.db.findOne<Case>({
      collection: 'cases',
      where: { id: { equals: guarded } },
    })
    expect(JSON.stringify(raw)).not.toMatch(/citizen|example/iu)
    expect(raw?.protectedWordHashes).toHaveLength(2)
    const versions = await payload.findVersions({
      collection: 'cases',
      where: { parent: { equals: guarded } },
    })
    expect(JSON.stringify(versions.docs)).not.toMatch(/citizen|example/iu)
  })

  it('lets only the owner add protected words', async () => {
    const member = await payload.create({
      collection: 'users',
      data: {
        cases: [{ case: guarded }],
        email: 'pseudonym-member@example.com',
        password: 'a-long-test-password',
      },
    })
    const asMember = { overrideAccess: false, user: { ...member, collection: 'users' as const } }
    await payload.update({
      collection: 'cases',
      data: { protectWords: ['Member Word'] },
      id: guarded,
      ...asMember,
    })
    const read = await payload.findByID({ collection: 'cases', id: guarded })
    expect(read.protectedWordCount).toBe(2)
    const results = await getAccessResults({ req: await createLocalReq(asMember, payload) })
    expect(results.collections?.['cases']?.fields).not.toHaveProperty('protectWords')
  })

  it('shows the protected words box on the case screen, empty and ready to type in', async () => {
    // The admin screen leaves out any field its user cannot read, so the box must be readable.
    const user = (
      await payload.find({
        collection: 'users',
        where: { email: { equals: 'pseudonym-owner@example.com' } },
      })
    ).docs[0]
    const req = await createLocalReq({ user: { ...user, collection: 'users' } as never }, payload)
    const results = await getAccessResults({ req })
    expect(results.collections?.['cases']?.fields).toMatchObject({ protectWords: true })
    // Payload also shows virtual fields read-only unless they say otherwise.
    const fields: Field[] = payload.collections['cases'].config.fields
    const editable = fields.filter(
      (field) => 'name' in field && ['forgetProtectedWords', 'protectWords'].includes(field.name),
    )
    expect(editable.map((field) => field.admin)).toMatchObject([
      { readOnly: false },
      { readOnly: false },
    ])
  })

  it('refuses a record in the case that contains a protected word', async () => {
    await expect(source(guarded, matterId, { title: 'Letter from Jane Citizen' })).rejects.toThrow(
      /title/u,
    )
    await expect(
      source(guarded, matterId, { summary: 'Sent from JANE@EXAMPLE.COM' }),
    ).rejects.toThrow(/summary/u)
    await expect(
      payload.create({ collection: 'people', data: { name: 'Jane Citizen', case: [guarded] } }),
    ).rejects.toThrow(/name/u)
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
    ).rejects.toThrow(/summary/u)
    const added = await payload.update({
      collection: 'cases',
      id: guarded,
      data: { protectWords: ['@janec'] },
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
      data: { forgetProtectedWords: true },
      overrideAccess: false,
      user: { ...user, collection: 'users' },
    })
    expect(tried).toMatchObject({ protectedWordCount: 3 })
    const forgot = await payload.update({
      collection: 'cases',
      id: guarded,
      data: { forgetProtectedWords: true },
    })
    expect(forgot).toMatchObject({ protectedWordCount: 0 })
  })
})
