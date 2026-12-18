import type { CollectionConfig, TextFieldSingleValidation } from 'payload';

import { text } from 'payload/shared';

import type { Provision } from '../payload-types';
import type { CheckIn } from './checkIn';

import { signedInOnly } from '../access/signedIn';
import { relationId } from '../db/relationId';
import { keepAllVersions } from './history';
import { peekCell } from '../peek/cell';
import { navGroups } from '../nav/groups';

/**
 * One section, rule or schedule of an Act or other authority, with a reminder of a few words and
 * our own description. A mention of the section shows these, so a reader need not look it up.
 */
export const Provisions: CollectionConfig = {
  slug: 'provisions',
  access: signedInOnly({ shared: true }),
  admin: {
    group: navGroups.law,
    defaultColumns: ['section', 'authority', 'reminder'],
    description: 'Sections of Acts and other authorities, each with a reminder of what it says.',
    listSearchableFields: ['section', 'reminder', 'what'],
    useAsTitle: 'section',
  },
  fields: [
    {
      name: 'authority',
      type: 'relationship',
      admin: {
        components: peekCell,
        description: 'The Act, rules or other authority this is part of.',
      },
      relationTo: 'authorities',
      required: true,
    },
    {
      name: 'section',
      type: 'text',
      admin: {
        description:
          'As it is cited, without "s": such as "17", "49J", "Sch 2" or "Chapter 1, Rule 2".',
      },
      maxLength: 40,
      required: true,
      // The database refuses a repeat too, but with an unreadable message.
      validate: (async (value, options) => {
        const { id, req, siblingData } = options;
        if (!value) return 'Required.';
        const basic = text(value, options);
        if (basic !== true) return basic;
        const authority = relationId(siblingData.authority);
        if (authority === undefined) return true;
        const found = await req.payload.find({
          collection: 'provisions',
          depth: 0,
          limit: 1,
          req,
          trash: true,
          where: {
            and: [
              { authority: { equals: authority } },
              { section: { equals: value } },
              ...(id == null ? [] : [{ id: { not_equals: id } }]),
            ],
          },
        });
        return (
          found.totalDocs === 0 ||
          `Section "${value}" of this authority is already recorded, or in the trash.`
        );
      }) satisfies CheckIn<Provision, TextFieldSingleValidation>,
    },
    {
      name: 'reminder',
      type: 'text',
      admin: { description: 'A few words on what it says, such as "what a valid request needs".' },
      maxLength: 80,
      required: true,
    },
    {
      name: 'what',
      type: 'textarea',
      admin: { description: 'In our own words, what it does: not the heading in the Act.' },
      label: 'What it does',
      maxLength: 300,
    },
    {
      name: 'subsections',
      type: 'array',
      admin: {
        description: 'A reminder for a subsection, shown when a mention names it, such as "17(2)".',
        initCollapsed: false,
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'pinpoint',
              type: 'text',
              admin: { description: 'Such as "(2)" or "(1)(b)".', width: '30%' },
              maxLength: 20,
              required: true,
            },
            {
              name: 'reminder',
              type: 'text',
              admin: { width: '70%' },
              maxLength: 80,
              required: true,
            },
          ],
        },
      ],
    },
    {
      name: 'url',
      type: 'text',
      admin: { description: "Its own page, if the authority's link does not lead to it." },
      label: 'Link',
      maxLength: 2048,
    },
    {
      name: 'citedBySources',
      type: 'join',
      admin: { defaultColumns: ['title', 'matter', 'occurredAt'] },
      collection: 'sources',
      label: 'Cited by sources',
      on: 'citations.provision',
    },
    {
      name: 'citedByMatters',
      type: 'join',
      admin: { defaultColumns: ['reference', 'title'] },
      collection: 'matters',
      label: 'Cited by matters',
      on: 'citations.provision',
    },
  ],
  indexes: [{ fields: ['authority', 'section'], unique: true }],
  trash: true,
  versions: keepAllVersions,
};
