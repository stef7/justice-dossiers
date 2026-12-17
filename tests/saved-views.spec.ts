import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import type { User } from '@/payload-types';

import { testPayload } from './helpers/payload';

let payload: Payload;
let mine: User;
let theirs: User;

const as = (user: User) => ({
  overrideAccess: false,
  user: { ...user, collection: 'users' as const },
});

const person = async (email: string) =>
  payload.create({ collection: 'users', data: { email, password: 'a-long-test-password' } });

describe('saved views', () => {
  beforeAll(async () => {
    payload = await testPayload();
    mine = await person('views-mine@example.com');
    theirs = await person('views-theirs@example.com');
  });

  it('keeps a new view to the person who saved it', async () => {
    const view = await payload.create({
      collection: 'payload-query-presets',
      data: {
        title: 'Terms by list',
        relatedCollection: 'terms',
        groupBy: 'list',
        access: {
          read: { constraint: 'onlyMe' },
          update: { constraint: 'onlyMe' },
          delete: { constraint: 'onlyMe' },
        },
      },
      ...as(mine),
    });

    const seen = async (user: User) =>
      (await payload.find({ collection: 'payload-query-presets', ...as(user) })).docs.map(
        (doc) => doc.id,
      );

    await expect(seen(mine)).resolves.toContain(view.id);
    await expect(seen(theirs)).resolves.not.toContain(view.id);
  });

  it('offers saved views on every list', () => {
    const lists = payload.config.collections.filter(({ slug }) => !slug.startsWith('payload-'));

    expect(lists.filter((collection) => !collection.enableQueryPresets)).toStrictEqual([]);
  });
});
