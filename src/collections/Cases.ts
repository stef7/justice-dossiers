import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import type { Case } from '../payload-types'
import type { CheckIn } from './checkIn'
import { text } from 'payload/shared'

import { signedInOnly } from '../access/signedIn'
import { trashWhatOnlyThisCaseUses } from './caseDeletion'
import { keepAllVersions } from './history'

/** A case groups the matters, sources and deadlines that belong together. */
export const Cases: CollectionConfig = {
  slug: 'cases',
  access: signedInOnly({ shared: true }),
  admin: {
    defaultColumns: ['name', 'summary', 'pseudonymous'],
    listSearchableFields: ['name', 'summary'],
    useAsTitle: 'name',
  },
  fields: [
    { name: 'name', type: 'text', maxLength: 80, required: true, unique: true },
    { name: 'summary', type: 'textarea', maxLength: 600 },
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
      name: 'pseudonymous',
      type: 'checkbox',
      admin: { description: 'The case runs under a pseudonym.' },
      defaultValue: false,
    },
    {
      name: 'pseudonym',
      type: 'text',
      admin: {
        condition: (data) => Boolean(data?.['pseudonymous']),
        description: 'The name the case runs under, such as initials.',
      },
      maxLength: 40,
      validate: (async (value, options) =>
        options.siblingData.pseudonymous && !value
          ? 'Give the pseudonym the case runs under.'
          : text(value, options)) satisfies CheckIn<Case, TextFieldSingleValidation>,
    },
  ],
  trash: true,
  hooks: { beforeDelete: [trashWhatOnlyThisCaseUses] },
  versions: keepAllVersions,
}
