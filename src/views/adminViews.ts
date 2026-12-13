import type { Config } from 'payload'

/** The screens made for reading a case, beside the record types. */
export const ADMIN_VIEWS = {
  deadlines: {
    Component: '/views/DeadlinesView#DeadlinesView',
    path: '/deadlines',
  },
  find: { Component: '/views/FindView#FindView', path: '/find' },
  timeline: {
    Component: '/views/TimelineView#TimelineView',
    path: '/timeline',
  },
  missingOriginals: {
    Component: '/views/MissingOriginalsView#MissingOriginalsView',
    path: '/missing-originals',
  },
  missingLinks: {
    Component: '/views/UnplacedMentionsView#UnplacedMentionsView',
    path: '/missing-links',
  },
  oldMissingLinks: {
    Component: '/views/OldMissingLinksPath#OldMissingLinksPath',
    path: '/mentions-not-linked',
  },
} as const satisfies NonNullable<NonNullable<Config['admin']>['components']>['views']
