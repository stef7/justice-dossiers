import type { CollectionConfig, FieldAccess } from 'payload';

import { isOwner } from '../access/owner';
import { ownerOnly } from '../access/signedIn';
import { accessStrategy } from '../auth/accessStrategy';

const seesAllCases: FieldAccess = ({ req }) => isOwner(req.user);

export const Users: CollectionConfig = {
  slug: 'users',
  // Only an owner creates accounts. The very first account is created through
  // Payload's first-user screen, which bypasses this rule; that screen needs a
  // password, so it only works where passwords do (see README).
  access: { create: ownerOnly },
  admin: {
    // Listed under Admin at the top of the side menu (src/views/NavLinks), not among the records.
    group: false,
    useAsTitle: 'email',
  },
  auth: {
    // In production Cloudflare Access is the only way in: no password screen, no passwords to
    // leak. Development and tests keep email and password, as they run without Access. The
    // password columns stay either way, so both share one database schema.
    ...(process.env.NODE_ENV === 'production'
      ? { disableLocalStrategy: { enableFields: true, optionalPassword: true } }
      : {}),
    strategies: [accessStrategy()],
  },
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
        if (operation !== 'create') return data;
        const { totalDocs } = await req.payload.count({ collection: 'users', req });
        return totalDocs === 0 ? { ...data, allCases: true } : data;
      },
    ],
  },
};
