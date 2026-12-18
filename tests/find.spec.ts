import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import type { User } from '@/payload-types';
import { findEverywhere } from '@/views/find';

import { testPayload } from './helpers/payload';

let payload: Payload;
let owner: User;
let member: User;

const viewer = (user: User) => ({ payload, user: { ...user, collection: 'users' as const } });

const groups = async (user: User, text: string) => {
  const { results } = await findEverywhere(viewer(user), text);
  return Object.fromEntries(
    [...new Set(results.map((result) => result.slug))].map((slug) => [
      slug,
      results.filter((result) => result.slug === slug).map((result) => result.title),
    ]),
  );
};

describe('find screen', () => {
  beforeAll(async () => {
    payload = await testPayload();
    const body = await payload.create({
      collection: 'bodies',
      data: { name: 'Findable Agency', kind: 'agency' },
    });
    const shared = (await payload.create({ collection: 'cases', data: { name: 'Find case one' } }))
      .id;
    const hidden = (await payload.create({ collection: 'cases', data: { name: 'Find case two' } }))
      .id;
    owner = await payload.create({
      collection: 'users',
      data: { allCases: true, email: 'find-owner@example.com', password: 'a-long-test-password' },
    });
    member = await payload.create({
      collection: 'users',
      data: {
        cases: [{ case: shared }],
        email: 'find-member@example.com',
        password: 'a-long-test-password',
      },
    });
    const matter = async (title: string, caseId: number) =>
      payload.create({
        collection: 'matters',
        data: { title, kind: 'request', body: body.id, case: caseId },
      });
    await matter('Findable request in view', shared);
    await matter('Findable request out of view', hidden);
  });

  it('finds every kind of record by the fields of its own list', async () => {
    const found = await groups(owner, 'Findable');

    expect(found['bodies']).toStrictEqual(['Findable Agency']);
    expect(found['matters']).toHaveLength(2);
    expect(found['matters']?.[0]).toBe('Findable request in view');
  });

  it('shows only records from cases the person can see', async () => {
    const found = await groups(member, 'Findable request');

    expect(found['matters']).toStrictEqual(['Findable request in view']);
  });

  it('waits for more than one letter', async () => {
    await expect(findEverywhere(viewer(owner), ' F ')).resolves.toStrictEqual({
      results: [],
      totals: [],
    });
  });
});
