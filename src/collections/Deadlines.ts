import type { CollectionConfig, DateFieldValidation, FilterOptions, Validate } from 'payload';

import type { Deadline } from '../payload-types';

import { audienceField } from '../access/audience';
import { signedInOnly } from '../access/signedIn';
import { isBlank } from './checkIn';
import type { CheckIn } from './checkIn';
import { citations } from './citations';
import { keepAllVersions } from './history';
import { matterField } from './matterField';
import { partyField } from './parties';
import { relationId } from '../db/relationId';
import { peekCell } from '../peek/cell';
import { dayFormat } from './dateDisplay';
import { navGroups } from '../nav/groups';

const hasCitations = (sibling: Partial<Deadline>) =>
  Array.isArray(sibling.citations) && sibling.citations.length > 0;

/** A deadline is set by a source, or by a rule it cites, such as a section of an Act. */
const setBySourceOrRule: CheckIn<Deadline, Validate> = (value, { siblingData }) =>
  !isBlank(value) || hasCitations(siblingData)
    ? true
    : 'Give the source that set this deadline, or cite the rule that sets it.';

/** Another deadline in the same case: the one that replaced this. */
const otherInSameCase: FilterOptions<Deadline> = ({ data, id }) => {
  const caseId = relationId(data.case);
  return {
    and: [
      ...(caseId === undefined ? [] : [{ case: { equals: caseId } }]),
      ...(id === undefined ? [] : [{ id: { not_equals: id } }]),
    ],
  };
};

/** Ways a deadline can end without being met. */
export const closedWithoutMeeting = [
  { label: 'We let it pass', value: 'letPass' },
  { label: 'No longer applies', value: 'noLongerApplies' },
] as const satisfies { label: string; value: string }[];

/**
 * Something owed by a date, set by a source or a rule. It ends when a source meets it, a later
 * deadline replaces it, or it is closed without being met.
 */
export const Deadlines: CollectionConfig = {
  slug: 'deadlines',
  access: signedInOnly({ audience: true }),
  defaultSort: 'dueOn',
  admin: {
    group: navGroups.caseWork,
    defaultColumns: ['summary', 'case', 'matter', 'owedBy', 'dueOn', 'metBy'],
    useAsTitle: 'summary',
  },
  fields: [
    audienceField,
    {
      name: 'summary',
      type: 'text',
      admin: { description: 'What has to be done, in one line.' },
      maxLength: 150,
      required: true,
    },
    matterField,
    partyField('owedBy', 'Who has to act: a person in this case (you are one too), or a body.', {
      required: 'Say who has to act.',
    }),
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
      admin: {
        date: { displayFormat: dayFormat },
        description: 'When it was set. Required with a source.',
      },
      validate: ((value, { siblingData }) =>
        isBlank(value) && !isBlank(siblingData.setBy)
          ? 'Give the date the source set it.'
          : true) satisfies CheckIn<Deadline, DateFieldValidation>,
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
      admin: { date: { displayFormat: dayFormat }, description: 'The last day to do it.' },
      required: true,
      validate: ((value, { siblingData }) => {
        if (!value) return 'A due date is required.';
        const setOn = siblingData.setOn;
        if (setOn && new Date(value) < new Date(setOn)) {
          return 'The due date cannot be before the date it was set.';
        }
        return true;
      }) satisfies CheckIn<Deadline, DateFieldValidation>,
    },
    {
      name: 'metBy',
      type: 'relationship',
      admin: {
        components: peekCell,
        description:
          'The source that met it. A deadline with none of Met by, Replaced by or Closed without being met is still outstanding.',
      },
      relationTo: 'sources',
    },
    {
      name: 'replacedBy',
      type: 'relationship',
      admin: {
        components: peekCell,
        description:
          'The later deadline that replaced this one, such as an extension or a new date.',
      },
      filterOptions: otherInSameCase,
      relationTo: 'deadlines',
    },
    {
      name: 'closedAs',
      type: 'select',
      admin: {
        description:
          'For a deadline that ended without being met: an option you chose not to take, or one that something else made moot.',
      },
      label: 'Closed without being met',
      options: [...closedWithoutMeeting],
    },
    {
      ...citations,
      admin: {
        description:
          'The rule that sets the deadline, such as "s 15(5)", and any other authority it cites.',
        initCollapsed: false,
      },
    },
  ],
  trash: true,
  versions: keepAllVersions,
};
