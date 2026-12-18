import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { testPayload } from './helpers/payload';

let payload: Payload;

describe('case column on lists', () => {
  beforeAll(async () => {
    payload = await testPayload();
  });

  it('shows the case column on every list of records that belong to a case', () => {
    const caseScoped = payload.config.collections.filter((collection) =>
      collection.fields.some(
        (field) => 'name' in field && field.name === 'case' && field.type === 'relationship',
      ),
    );

    expect(caseScoped.map(({ slug }) => slug).toSorted()).toStrictEqual([
      'deadlines',
      'matters',
      'media',
      'people',
      'sources',
    ]);

    for (const { admin, fields } of caseScoped) {
      const caseField = fields.find((field) => 'name' in field && field.name === 'case');

      expect(caseField?.admin?.disableListColumn).toBe(false);
      // Second, so the first column still links to the record.
      expect(admin.defaultColumns?.[1]).toBe('case');
      expect(admin.components?.beforeListTable).toContain('/lists/HideCaseColumn#HideCaseColumn');
    }
  });
});
