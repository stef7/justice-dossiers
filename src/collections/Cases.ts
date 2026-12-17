import type { CollectionConfig } from 'payload';

import { signedInOnly } from '../access/signedIn';
import { trashWhatOnlyThisCaseUses } from './caseDeletion';
import { keepAllVersions } from './history';
import { navGroups } from '../nav/groups';

/** A case groups the matters, sources and deadlines that belong together. */
export const Cases: CollectionConfig = {
  slug: 'cases',
  access: signedInOnly({ shared: true }),
  admin: {
    group: navGroups.caseWork,
    defaultColumns: ['name', 'summary', 'pseudonym'],
    listSearchableFields: ['name', 'summary'],
    useAsTitle: 'name',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      admin: { description: 'What the case is called. Unique.' },
      maxLength: 80,
      required: true,
      unique: true,
    },
    {
      name: 'summary',
      type: 'textarea',
      admin: { description: 'A few lines on what the case is about. 600 characters at most.' },
      maxLength: 600,
    },
    {
      name: 'whenDeleted',
      type: 'radio',
      admin: {
        description:
          'What happens when this case is deleted for good. Files shared with other cases always stay.',
      },
      defaultValue: 'trash-own',
      options: [
        { label: 'Move what only this case uses to the trash', value: 'trash-own' },
        { label: 'Keep everything', value: 'keep' },
      ],
    },
    {
      name: 'pseudonym',
      type: 'text',
      admin: {
        description:
          'The name the case runs under, such as initials. Leave blank if the case runs under real names.',
      },
      maxLength: 40,
    },
  ],
  trash: true,
  hooks: { beforeDelete: [trashWhatOnlyThisCaseUses] },
  versions: keepAllVersions,
};
