import type { ArrayField } from 'payload'

/** The laws, decisions and guidelines a record cites, each with an optional pinpoint. */
export const citations: ArrayField = {
  name: 'citations',
  type: 'array',
  admin: {
    description: 'Each authority this cites, with the paragraph or section if it names one.',
    initCollapsed: false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'authority',
          type: 'relationship',
          admin: { width: '70%' },
          relationTo: 'authorities',
          required: true,
        },
        {
          name: 'pinpoint',
          type: 'text',
          maxLength: 40,
          admin: {
            description: 'Such as "para 17" or "s 11A(5)".',
            width: '30%',
          },
        },
      ],
    },
  ],
}
