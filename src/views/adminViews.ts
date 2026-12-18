import type { Config } from 'payload';

/** The screens made for reading a case, each with the title its tab shows. */
export const ADMIN_VIEWS = {
  deadlines: {
    Component: '/views/DeadlinesView#DeadlinesView',
    path: '/deadlines',
    meta: { title: 'Upcoming' },
  },
  find: { Component: '/views/FindView#FindView', path: '/find', meta: { title: 'Find' } },
  timeline: {
    Component: '/views/TimelineView#TimelineView',
    path: '/timeline',
    meta: { title: 'Timeline' },
  },
  missingOriginals: {
    Component: '/views/MissingOriginalsView#MissingOriginalsView',
    path: '/missing-originals',
    meta: { title: 'Missing originals' },
  },
  missingLinks: {
    Component: '/views/UnplacedMentionsView#UnplacedMentionsView',
    path: '/missing-links',
    meta: { title: 'Missing links' },
  },
  oldMissingLinks: {
    Component: '/views/OldMissingLinksPath#OldMissingLinksPath',
    path: '/mentions-not-linked',
  },
} as const satisfies NonNullable<NonNullable<Config['admin']>['components']>['views'];
