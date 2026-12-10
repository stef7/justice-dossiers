import type { CollectionConfig } from 'payload'

import { signedIn } from '../access/signedIn'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    // Private by default: only a signed-in user can read files.
    read: signedIn,
  },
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
