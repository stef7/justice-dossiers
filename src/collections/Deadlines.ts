import type {
  ArrayField,
  CollectionConfig,
  DateFieldValidation,
  RelationshipField,
  Validate,
} from 'payload'

import type { Deadline } from '../payload-types'

import { audienceField } from '../access/audience'
import { signedInOnly } from '../access/signedIn'
import { refuseProtectedWords } from '../guards/pseudonym'
import type { CheckIn } from './checkIn'
import { citations } from './citations'
import { keepAllVersions } from './history'
import { matterField } from './matterField'
import { partyField } from './parties'
import { peekCell } from '../peek/cell'

const hasCitations = (sibling: Partial<Deadline>) =>
  Array.isArray(sibling.citations) && sibling.citations.length > 0

const owedBy = partyField(
  'owedBy',
  'Who has to act: a person in this case (you are one too), or a body.',
)

/** A deadline is set by a source, or by a rule it cites, such as a section of an Act. */
const setBySourceOrRule: CheckIn<Deadline, Validate> = (value, { siblingData }) =>
  value || hasCitations(siblingData)
    ? true
    : 'Give the source that set this deadline, or cite the rule that sets it.'

/** Something owed by a date, set by a source or a rule, and met by another source. */
export const Deadlines: CollectionConfig = {
  slug: 'deadlines',
  access: signedInOnly({ audience: true }),
  admin: {
    defaultColumns: ['summary', 'matter', 'owedBy', 'dueOn', 'metBy'],
    useAsTitle: 'summary',
  },
  fields: [
    audienceField,
    { name: 'summary', type: 'text', maxLength: 150, required: true },
    matterField,
    {
      ...owedBy,
      required: true,
      // A custom check replaces Payload's own, so it has to refuse an empty value itself.
      validate: (value, args) =>
        value ? owedBy.validate!(value as never, args as never) : 'Say who has to act.',
    } as RelationshipField,
    {
      name: 'setBy',
      type: 'relationship',
      admin: { description: 'The source that set this deadline. Leave empty when a rule sets it.' },
      relationTo: 'sources',
      validate: setBySourceOrRule,
    },
    {
      name: 'setOn',
      type: 'date',
      admin: { description: 'When it was set. Required with a source.' },
      validate: ((value, { siblingData }) =>
        !value && siblingData.setBy ? 'Give the date the source set it.' : true) satisfies CheckIn<
        Deadline,
        DateFieldValidation
      >,
    },
    {
      name: 'derived',
      type: 'checkbox',
      admin: { description: 'Ticked when the due date was worked out from a rule, not stated.' },
      defaultValue: false,
    },
    {
      name: 'dueOn',
      type: 'date',
      required: true,
      validate: ((value, { siblingData }) => {
        if (!value) return 'A due date is required.'
        const setOn = siblingData.setOn
        if (setOn && new Date(value) < new Date(setOn)) {
          return 'The due date cannot be before the date it was set.'
        }
        return true
      }) satisfies CheckIn<Deadline, DateFieldValidation>,
    },
    {
      name: 'metBy',
      type: 'relationship',
      admin: {
        components: peekCell,
        description: 'The source that met it. Empty means it is still outstanding.',
      },
      relationTo: 'sources',
    },
    {
      ...(citations as ArrayField),
      admin: {
        description:
          'The rule that sets the deadline, such as "s 15(5)", and any other authority it cites.',
        initCollapsed: false,
      },
    },
  ],
  hooks: { beforeChange: [refuseProtectedWords] },
  trash: true,
  versions: keepAllVersions,
}
