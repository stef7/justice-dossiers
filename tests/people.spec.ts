import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

type AsUser = { overrideAccess: false; user: Record<string, unknown> & { collection: 'users' } };

let payload: Payload;
let caseA: number;
let caseB: number;
let matterA: number;
let bodyId: number;
let inA: AsUser;

const person = async (name: string, cases: number[]) =>
  (await payload.create({ collection: 'people', data: { name, case: cases } })).id;

const source = async (data: Record<string, unknown>) =>
  payload.create({
    collection: 'sources',
    data: {
      title: 'People test email',
      matter: [matterA],
      case: caseA,
      occurredAt: '2020-01-02T03:04:00.000Z',
      direction: 'received',
      channel: 'email',
      ...data,
    },
  });

describe('people', () => {
  beforeAll(async () => {
    payload = await testPayload();
    await payload.create({
      collection: 'users',
      data: { email: 'people-owner@example.com', password: 'a-long-test-password' },
    });
    caseA = (await payload.create({ collection: 'cases', data: { name: 'People case A' } })).id;
    caseB = (await payload.create({ collection: 'cases', data: { name: 'People case B' } })).id;
    bodyId = (
      await payload.create({
        collection: 'bodies',
        data: { name: 'People Test Agency', kind: 'agency' },
      })
    ).id;
    matterA = (
      await payload.create({
        collection: 'matters',
        data: {
          reference: 'PPL-0001',
          title: 'Example',
          kind: 'request',
          body: bodyId,
          case: caseA,
        },
      })
    ).id;
    const user = await payload.create({
      collection: 'users',
      data: {
        cases: [{ case: caseA }],
        email: 'people-a@example.com',
        password: 'a-long-test-password',
      },
    });
    inA = { overrideAccess: false, user: { ...user, collection: 'users' } };
  });

  it('shows a person only to the cases they belong to', async () => {
    await person('Visible In A', [caseA]);
    await person('Only In B', [caseB]);
    const names = (await payload.find({ collection: 'people', limit: 100, ...inA })).docs.map(
      (doc) => doc.name,
    );
    expect(names).toContain('Visible In A');
    expect(names).not.toContain('Only In B');
  });

  it('records who a source is from, to and copied to', async () => {
    const sender = await person('Sender Person', [caseA]);
    const copied = await person('Copied Person', [caseA]);
    const created = await source({
      from: { relationTo: 'people', value: sender },
      onBehalfOf: { relationTo: 'bodies', value: bodyId },
      to: [{ relationTo: 'bodies', value: bodyId }],
      cc: [{ relationTo: 'people', value: copied }],
      bcc: [],
    });
    const read = await payload.findByID({ collection: 'sources', id: created.id, depth: 0 });
    expect(read.from).toStrictEqual({ relationTo: 'people', value: sender });
    expect(read.cc).toStrictEqual([{ relationTo: 'people', value: copied }]);
  });

  it('refuses a person from another case', async () => {
    const outsider = await person('Outsider Person', [caseB]);
    await expect(source({ to: [{ relationTo: 'people', value: outsider }] })).rejects.toThrow(
      /To/u,
    );
  });

  it('refuses a person from another case added later', async () => {
    const outsider = await person('Later Outsider', [caseB]);
    const created = await source({});
    await expect(
      payload.update({
        collection: 'sources',
        id: created.id,
        data: { cc: [{ relationTo: 'people', value: outsider }] },
      }),
    ).rejects.toThrow(/Cc/u);
  });

  it('accepts a person who belongs to several cases', async () => {
    const both = await person('Both Cases Person', [caseA, caseB]);
    await expect(source({ from: { relationTo: 'people', value: both } })).resolves.toBeTruthy();
  });

  it('takes the new directions', async () => {
    await expect(source({ direction: 'between-others' })).resolves.toBeTruthy();
    await expect(source({ direction: 'published' })).resolves.toBeTruthy();
  });

  it('refuses a person with no name', async () => {
    await expect(
      payload.create({ collection: 'people', data: { case: [caseA] } as never }),
    ).rejects.toThrow(/Name/u);
  });
});
