import type { CollectionConfig, FieldAccess } from 'payload'

import { isOwner } from '../access/owner'

const seesAllCases: FieldAccess = ({ req }) => isOwner(req.user)

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [
    {
      name: 'allCases',
      type: 'checkbox',
      access: { create: seesAllCases, update: seesAllCases },
      admin: { description: 'Can see and edit every case, and decide who else can.' },
      defaultValue: false,
    },
  ],
  hooks: {
    beforeChange: [
      // The very first account is the owner. Everyone after starts with no cases.
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const { totalDocs } = await req.payload.count({ collection: 'users', req })
        return totalDocs === 0 ? { ...data, allCases: true } : data
      },
    ],
  },
}
