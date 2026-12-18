import type { CollectionSlug, Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;

/** The same query the admin list builds when someone types in its search box. */
const search = async (collection: CollectionSlug, fields: string[], text: string) =>
  payload.find({
    collection,
    where: { or: fields.map((field) => ({ [field]: { like: text } })) },
  });

describe('list search and sort', () => {
  beforeAll(async () => {
    payload = await testPayload();
  });

  it('searches every listed field and sorts by every default without a database error', async () => {
    const lists = payload.config.collections.filter(
      (collection) => collection.admin.listSearchableFields,
    );

    expect(lists.length).toBeGreaterThan(5);

    await Promise.all(
      lists.map(async ({ admin, defaultSort, slug }) => {
        await expect(
          search(slug, admin.listSearchableFields ?? [], 'zz-none'),
        ).resolves.toBeDefined();
        await expect(
          payload.find({
            collection: slug,
            ...(typeof defaultSort === 'string' && { sort: defaultSort }),
          }),
        ).resolves.toBeDefined();
      }),
    );
  });

  it('finds a person by one of their other spellings', async () => {
    const { id: caseId } = await payload.create({
      collection: 'cases',
      data: { name: 'List search case' },
    });
    const person = await payload.create({
      collection: 'people',
      data: { name: 'Listsearch Person', aliases: ['Lystsearch Persen'], case: [caseId] },
    });

    const found = await search('people', ['name', 'aliases'], 'Lystsearch');

    expect(found.docs.map((doc) => doc.id)).toContain(person.id);

    await payload.delete({ collection: 'people', id: person.id });
    await payload.delete({ collection: 'cases', id: caseId });
  });
});
