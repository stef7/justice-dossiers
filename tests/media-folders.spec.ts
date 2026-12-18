import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import type { User } from '@/payload-types';

import { testPayload } from './helpers/payload';

let payload: Payload;
let owner: User;
let other: User;

const as = (user: User) => ({
  overrideAccess: false,
  user: { ...user, collection: 'users' as const },
});

describe('media folders', () => {
  beforeAll(async () => {
    payload = await testPayload();
    owner = await payload.create({
      collection: 'users',
      data: {
        email: 'folders-owner@example.com',
        password: 'a-long-test-password',
        allCases: true,
      },
    });
    other = await payload.create({
      collection: 'users',
      data: { email: 'folders-other@example.com', password: 'a-long-test-password' },
    });
  });

  it('lets an owner make folders for files', async () => {
    const folder = await payload.create({
      collection: 'payload-folders',
      data: { name: 'Owner folder', folderType: ['media'] },
      ...as(owner),
    });

    expect(folder.name).toBe('Owner folder');
  });

  it('hides folders from anyone who is not an owner', async () => {
    await expect(payload.find({ collection: 'payload-folders', ...as(other) })).rejects.toThrow(
      'You are not allowed to perform this action.',
    );
    await expect(
      payload.create({ collection: 'payload-folders', data: { name: 'Theirs' }, ...as(other) }),
    ).rejects.toThrow('You are not allowed to perform this action.');
  });
});
