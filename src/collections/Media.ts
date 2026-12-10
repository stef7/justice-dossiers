import type { CollectionConfig } from 'payload'

import { signedInOnly } from '../access/signedIn'

export const Media: CollectionConfig = {
  slug: 'media',
  // Private by default. Which cases a file belongs to is added by the case plugin.
  access: signedInOnly(),
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  trash: true,
  upload: {
    // These are not supported on Workers yet due to lack of sharp
    crop: false,
    focalPoint: false,
  },
}
