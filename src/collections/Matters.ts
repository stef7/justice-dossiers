import type { CollectionConfig, DateFieldValidation } from 'payload';

import type { Matter } from '../payload-types';

import { audienceField } from '../access/audience';
import { signedInOnly } from '../access/signedIn';
import { isBlank } from './checkIn';
import type { CheckIn } from './checkIn';
import { citations } from './citations';
import { keepAllVersions } from './history';
import { termField } from './Terms';
import { peekCell } from '../peek/cell';
import { dayFormat } from './dateDisplay';
import { navGroups } from '../nav/groups';

/** One proceeding with one body: a request, a review, a complaint, a submission. */
export const Matters: CollectionConfig = {
  slug: 'matters',
  access: signedInOnly({ audience: true }),
  defaultSort: 'title',
  admin: {
    group: navGroups.caseWork,
    defaultColumns: ['title', 'case', 'shortName', 'reference', 'kind', 'body'],
    listSearchableFields: ['title', 'shortName', 'reference', 'otherReferences'],
    useAsTitle: 'title',
  },
  fields: [
    audienceField,
    {
      name: 'shortName',
      type: 'text',
      label: 'Our short name',
      maxLength: 30,
      admin: {
        description:
          'Our short label, shown first in lists. Make it say at a glance which case and which matter, such as "Council FOI 1" or "Uni background", not "R1". Must be unique. If empty: lists show the reference instead; if no reference, the title.',
      },
      unique: true,
    },
    {
      name: 'reference',
      type: 'text',
      maxLength: 40,
      admin: {
        description:
          "The body's own reference for this matter, exactly as it writes it. Leave empty if it gave none.",
      },
      unique: true,
    },
    {
      name: 'otherReferences',
      type: 'text',
      admin: {
        description:
          "Other references for the same matter, such as a second body's number, another spelling, or the self-made one it had before.",
      },
      hasMany: true,
      maxLength: 60,
    },
    {
      name: 'title',
      type: 'text',
      admin: { description: 'What the matter is, in a few words.' },
      maxLength: 120,
      required: true,
    },
    {
      name: 'kind',
      type: 'select',
      admin: { description: 'What sort of matter it is.' },
      options: ['request', 'review', 'complaint', 'submission', 'correspondence', 'other'],
      required: true,
    },
    {
      name: 'body',
      type: 'relationship',
      admin: { components: peekCell, description: 'The body the matter is with.' },
      relationTo: 'bodies',
      required: true,
    },
    {
      name: 'parent',
      type: 'relationship',
      admin: {
        components: peekCell,
        description: 'The matter this one arises from, such as the request under review.',
      },
      relationTo: 'matters',
    },
    {
      name: 'status',
      type: 'select',
      admin: { description: 'Where the matter stands now.' },
      defaultValue: 'open',
      options: [
        { label: 'Open', value: 'open' },
        { label: 'Waiting on them', value: 'waiting-on-them' },
        { label: 'Waiting on me', value: 'waiting-on-me' },
        { label: 'Closed', value: 'closed' },
        { label: 'Dropped', value: 'dropped' },
        { label: 'Unknown', value: 'unknown' },
      ],
    },
    termField(
      'outcome',
      'matter-outcome',
      'How it ended. The section it rests on goes in citations.',
    ),
    {
      name: 'outcomeOn',
      type: 'date',
      admin: {
        date: { displayFormat: dayFormat, pickerAppearance: 'dayOnly' },
        description: 'When the outcome was given.',
      },
      validate: ((value, { siblingData }) =>
        !isBlank(value) && isBlank(siblingData.outcome)
          ? 'Give the outcome before its date.'
          : true) satisfies CheckIn<Matter, DateFieldValidation>,
    },
    citations,
  ],
  trash: true,
  versions: keepAllVersions,
};
