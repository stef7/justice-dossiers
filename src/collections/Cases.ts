import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import type { Case } from '../payload-types'
import type { CheckIn } from './checkIn'
import { text } from 'payload/shared'

import { isOwner } from '../access/owner'
import { signedInOnly } from '../access/signedIn'
import { guardCase } from '../guards/pseudonym'
import { trashWhatOnlyThisCaseUses } from './caseDeletion'
import { keepAllVersions } from './history'

/** A case groups the matters, sources and deadlines that belong together. */
export const Cases: CollectionConfig = {
  slug: 'cases',
  access: signedInOnly({ shared: true }),
  admin: { useAsTitle: 'name' },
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
      admin: { description: 'The case runs under a pseudonym. Protected words are then refused.' },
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
    {
      name: 'protectWords',
      type: 'text',
      // Only the owner adds protected words. Nobody reads them back: the box is always empty.
      access: {
        create: ({ req }) => isOwner(req.user),
        read: ({ req }) => isOwner(req.user),
        update: ({ req }) => isOwner(req.user),
      },
      admin: {
        condition: (data) => Boolean(data?.['pseudonymous']),
        // Payload shows virtual fields read-only unless told otherwise.
        readOnly: false,
        description:
          'Each real name, email address, phone number or handle to keep out of this case, one per entry. They are kept only as a keyed hash, so nobody can read them back, and this box is always empty: saved words show only in the count below. Any record in the case that contains one is refused.',
      },
      hasMany: true,
      virtual: true,
    },
    {
      name: 'protectedWordCount',
      type: 'number',
      admin: {
        condition: (data) => Boolean(data?.['pseudonymous']),
        description: 'How many protected words the case has. Kept up to date by the app.',
        readOnly: true,
      },
    },
    {
      name: 'forgetProtectedWords',
      type: 'checkbox',
      access: { create: ({ req }) => isOwner(req.user), update: ({ req }) => isOwner(req.user) },
      admin: {
        condition: (data) => Boolean(data?.['pseudonymous']),
        description: 'Forget every protected word, to type the list again.',
        readOnly: false,
      },
      virtual: true,
    },
    {
      name: 'protectedWordHashes',
      type: 'text',
      access: { read: () => false },
      admin: { hidden: true },
      hasMany: true,
    },
  ],
  trash: true,
  hooks: { beforeChange: [guardCase], beforeDelete: [trashWhatOnlyThisCaseUses] },
  versions: keepAllVersions,
}
