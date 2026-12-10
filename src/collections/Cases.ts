import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'
import { trashWhatOnlyThisCaseUses } from './caseDeletion'
import { keepAllVersions } from './history'

/** A case groups the matters, sources and deadlines that belong together. */
export const Cases: CollectionConfig = {
  slug: 'cases',
  access: signedInOnly({ shared: true }),
  admin: { useAsTitle: 'name' },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    { name: 'summary', type: 'textarea' },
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
  ],
  trash: true,
  hooks: { beforeDelete: [trashWhatOnlyThisCaseUses] },
  versions: keepAllVersions,
}
