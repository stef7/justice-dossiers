import type { ArrayField, RelationshipFieldSingleValidation, Where } from 'payload'

import type { Source } from '../payload-types'
import type { CheckIn } from './checkIn'

import { relationId } from '../db/relationId'

/** One row of a record's citations. */
type Citation = NonNullable<Source['citations']>[number]

/**
 * The laws, decisions and guidelines a record cites, each with an optional pinpoint, and the
 * recorded provision it points at, if there is one.
 */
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
    {
      name: 'provision',
      type: 'relationship',
      admin: { description: 'The recorded section the pinpoint names, if it is recorded.' },
      // Only the cited authority's own sections are offered.
      filterOptions: ({ siblingData }): Where | true => {
        const authority = relationId(
          typeof siblingData === 'object' && siblingData !== null && 'authority' in siblingData
            ? siblingData.authority
            : undefined,
        )
        return authority === undefined ? true : { authority: { equals: authority } }
      },
      relationTo: 'provisions',
      validate: (async (value, { req, siblingData }) => {
        const id = relationId(value)
        if (id === undefined) return true
        const provision = await req.payload
          .findByID({ collection: 'provisions', depth: 0, id, req })
          .catch(() => undefined)
        if (!provision) return 'No such provision.'
        return (
          relationId(provision.authority) === relationId(siblingData.authority) ||
          'Must be a section of the cited authority.'
        )
      }) satisfies CheckIn<Citation, RelationshipFieldSingleValidation>,
    },
  ],
}
