import type {
  CollectionConfig,
  SelectFieldSingleValidation,
  TextFieldSingleValidation,
} from 'payload';
import { select, text } from 'payload/shared';

import type { Source } from '../payload-types';

import { audienceField } from '../access/audience';
import { signedInOnly } from '../access/signedIn';
import { isBlank } from './checkIn';
import type { CheckIn } from './checkIn';
import { citations } from './citations';
import { keepAllVersions } from './history';
import { hashFromFile } from './sourceHash';
import { matterField } from './matterField';
import { partOfFields } from './partOf';
import { termField } from './Terms';
import { partyField } from './parties';
import { channels, directions, directionsWithChannel, optionsOf } from './sourceOptions';
import { dayFormat } from './dateDisplay';
import { navGroups } from '../nav/groups';

/** One document or communication in a matter: an email, a letter, a decision, a call. */
export const Sources: CollectionConfig = {
  slug: 'sources',
  access: signedInOnly({ audience: true }),
  defaultSort: '-occurredAt',
  admin: {
    group: navGroups.caseWork,
    defaultColumns: ['title', 'case', 'matter', 'occurredAt', 'direction', 'from'],
    listSearchableFields: ['title', 'summary', 'text', 'sha256'],
    useAsTitle: 'title',
  },
  fields: [
    audienceField,
    {
      name: 'title',
      type: 'text',
      admin: { description: 'What it is, such as its subject line or heading.' },
      maxLength: 150,
      required: true,
    },
    termField(
      'kind',
      'source-kind',
      'What it is: an email, a decision, a draft, a note made at the time.',
    ),
    {
      name: 'summary',
      type: 'text',
      admin: { description: 'One line on what it says or asks. 300 characters at most.' },
      maxLength: 300,
    },
    matterField,
    {
      name: 'datePrecision',
      type: 'select',
      admin: {
        description:
          'How much of the date is known. Exact is to the minute. For a day or month, store midday Melbourne time.',
      },
      defaultValue: 'exact',
      options: ['exact', 'day', 'month', 'range', 'unknown'],
    },
    {
      name: 'occurredAt',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'When it was sent, received or made. For a range, the earliest it could be.',
      },
      validate: (value: unknown, { siblingData }: { siblingData: Partial<Source> }) =>
        Boolean(value) ||
        siblingData.datePrecision === 'unknown' ||
        'Required unless the date is unknown.',
    },
    {
      name: 'occurredBy',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'For a range only: the latest it could be.',
      },
      validate: (value: unknown, { siblingData }: { siblingData: Partial<Source> }) => {
        const isRange = siblingData.datePrecision === 'range';
        if (!isRange) return isBlank(value) || 'Only for a range.';
        if (isBlank(value)) return 'Required for a range.';
        const from = siblingData.occurredAt;
        return (
          !from ||
          (typeof value === 'string' && Date.parse(value) > Date.parse(from)) ||
          'Must be after the earliest date.'
        );
      },
    },
    termField(
      'dateBasis',
      'date-basis',
      'Where the date comes from, such as the document itself or file metadata.',
    ),
    {
      name: 'documentDate',
      type: 'date',
      admin: {
        date: { displayFormat: dayFormat, pickerAppearance: 'dayOnly' },
        description: 'When the document itself was made, if different, such as a released record.',
      },
    },
    {
      name: 'direction',
      type: 'select',
      admin: {
        description:
          'Between others: passed between other people, such as a released email. Published: made public, such as an article.',
      },
      options: optionsOf(directions),
      required: true,
    },
    {
      name: 'channel',
      type: 'select',
      admin: { description: 'How it was sent or received. Needed for anything sent or received.' },
      options: optionsOf(channels),
      validate: (async (value, options) => {
        const direction = options.siblingData.direction;
        if (!value) {
          return (
            !direction ||
            !directionsWithChannel.includes(direction) ||
            'Required for anything sent or received.'
          );
        }
        return select(value, options);
      }) satisfies CheckIn<Source, SelectFieldSingleValidation>,
    },
    partyField('from', 'Who sent or made it.'),
    partyField('onBehalfOf', 'Whom the sender acted for, such as "as authorised agent for".'),
    partyField('to', 'Who it was sent to.', { many: true }),
    partyField('cc', 'Who was copied in.', { many: true }),
    partyField('bcc', 'Who was blind copied.', { many: true }),
    {
      name: 'file',
      type: 'upload',
      admin: { description: 'The stored original, if there is one.' },
      relationTo: 'media',
    },
    ...partOfFields,
    {
      name: 'sha256',
      type: 'text',
      admin: {
        description:
          'SHA-256 of the original, as 64 lowercase hex characters. Filled in from the stored file, if there is one. Several sources can share one file.',
      },
      index: true,
      validate: (value: null | string | undefined) =>
        !value || /^[0-9a-f]{64}$/u.test(value) || 'Must be 64 lowercase hex characters.',
    },
    {
      name: 'text',
      type: 'textarea',
      admin: { description: 'The full text, exactly as written.' },
    },
    {
      // Shown, never stored: the text as saved, with what it mentions as peek links.
      name: 'textWithMentions',
      type: 'ui',
      admin: { components: { Field: '/peek/SourceText#SourceText' } },
    },
    {
      name: 'url',
      type: 'text',
      admin: { description: 'Where it can be read online, if anywhere.' },
      maxLength: 2048,
    },
    termField(
      'fidelity',
      'fidelity',
      'How far the stored copy can be trusted to match the original.',
    ),
    termField('provenanceMethod', 'provenance-method', 'How this copy was obtained.'),
    {
      name: 'provenanceLink',
      type: 'text',
      admin: { description: 'Where the copy came from: a web address or chat link.' },
      maxLength: 2048,
      validate: (async (value, options) =>
        !value || /^https?:\/\/\S+$/u.test(value)
          ? text(value, options)
          : 'Must be a web address starting with http.') satisfies TextFieldSingleValidation,
    },
    citations,
  ],
  hooks: { beforeValidate: [hashFromFile] },
  trash: true,
  versions: keepAllVersions,
};
