import type { Payload } from 'payload';

import type { User } from '@/payload-types';
import { beforeAll, describe, expect, it } from 'vitest';

import { caseTimeline } from '@/views/timeline';

import { testPayload } from './helpers/payload';

let payload: Payload;
let caseId: number;
let matterId: number;
let open: number;
let secret: number;
let core: User;
let plain: User;

const as = (user: User) => ({
  overrideAccess: false,
  user: { ...user, collection: 'users' as const },
});
const viewer = (user: User) => ({ payload, user: { ...user, collection: 'users' as const } });

const source = async (title: string, data: Record<string, unknown> = {}, user?: User) =>
  payload.create({
    collection: 'sources',
    data: {
      title,
      matter: [matterId],
      case: caseId,
      occurredAt: '2020-01-02T01:00:00.000Z',
      direction: 'received',
      channel: 'email',
      ...data,
    } as never,
    ...(user ? as(user) : {}),
  });

const titles = async (user: User) =>
  (
    await payload.find({ collection: 'sources', where: { case: { equals: caseId } }, ...as(user) })
  ).docs
    .map((doc) => doc.title)
    .toSorted();

describe('records only the core group can see', () => {
  beforeAll(async () => {
    payload = await testPayload();
    caseId = (await payload.create({ collection: 'cases', data: { name: 'Audience case' } })).id;
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Audience Test Agency', kind: 'agency' },
    });
    matterId = (
      await payload.create({
        collection: 'matters',
        data: {
          reference: 'AUD-0001',
          title: 'Audience',
          kind: 'request',
          body: body.id,
          case: caseId,
        },
      })
    ).id;
    core = await payload.create({
      collection: 'users',
      data: {
        email: 'audience-core@example.com',
        password: 'a-long-test-password',
        cases: [{ case: caseId, core: true }],
      },
    });
    plain = await payload.create({
      collection: 'users',
      data: {
        email: 'audience-plain@example.com',
        password: 'a-long-test-password',
        cases: [{ case: caseId }],
      },
    });
    open = (await source('Open')).id;
    secret = (await source('Secret', { audience: 'core' })).id;
    await source('Inside', { audience: 'core', partOf: open });
  });

  it('shows core records only to the core group', async () => {
    await expect(titles(plain)).resolves.toStrictEqual(['Open']);
    await expect(titles(core)).resolves.toStrictEqual(['Inside', 'Open', 'Secret']);
  });

  it('hides core people, who can belong to several cases, from everyone else', async () => {
    await payload.create({
      collection: 'people',
      data: { name: 'Audience Core Person', case: [caseId], audience: 'core' },
    });
    const names = async (user: User) =>
      (
        await payload.find({
          collection: 'people',
          where: { name: { like: 'Audience' } },
          ...as(user),
        })
      ).docs.map((doc) => doc.name);
    await expect(names(plain)).resolves.toStrictEqual([]);
    await expect(names(core)).resolves.toStrictEqual(['Audience Core Person']);
  });

  it('hides core records from the timeline and from what a source contains', async () => {
    const timeline = await caseTimeline(viewer(plain), {
      caseId,
      today: '2020-02-01',
    });
    expect(timeline.map((entry) => entry.kind === 'source' && entry.title)).toStrictEqual(['Open']);
    const parent = await payload.findByID({
      collection: 'sources',
      id: open,
      depth: 1,
      ...as(plain),
    });
    expect((parent.contains?.docs ?? []).length).toBe(0);
    const seen = await payload.findByID({ collection: 'sources', id: open, depth: 1, ...as(core) });
    expect((seen.contains?.docs ?? []).length).toBe(1);
  });

  it('hides the history of a record that is core now, even versions saved before', async () => {
    const later = await source('Later');
    await payload.update({ collection: 'sources', id: later.id, data: { audience: 'core' } });
    const history = async (user: User, id: number) =>
      payload.findVersions({
        collection: 'sources',
        where: { parent: { equals: id } },
        ...as(user),
      });
    expect((await history(plain, later.id)).totalDocs).toBe(0);
    expect((await history(plain, secret)).totalDocs).toBe(0);
    expect((await history(core, later.id)).totalDocs).toBeGreaterThan(1);
    expect((await history(plain, open)).totalDocs).toBeGreaterThan(0);
  });

  it('lets only the core group mark a record core, or change one', async () => {
    await expect(source('Plain secret', { audience: 'core' }, plain)).rejects.toThrow(/Audience/u);
    await expect(source('Core secret', { audience: 'core' }, core)).resolves.toBeTruthy();
    await expect(
      payload.update({
        collection: 'sources',
        id: secret,
        data: { title: 'Changed' },
        ...as(plain),
      }),
    ).rejects.toThrow(/.+/u);
  });

  it('does not let anyone but an owner tick themselves into the core group', async () => {
    const updated = await payload.update({
      collection: 'users',
      id: plain.id,
      data: { cases: [{ case: caseId, core: true }] },
      ...as(plain),
    });
    expect(updated.cases?.[0]?.core).toBe(false);
  });
});
