/**
 * The side menu's headings for the record types, by kind. Headings appear in the order of the
 * first collection in each, as listed in payload.config.ts.
 */
export const navGroups = {
  /** A case and what happens in it: matters, the sources that record it, deadlines. */
  caseWork: 'Case work',
  /** Who is involved: people and the bodies they act for. */
  parties: 'People and bodies',
  /** The law cited: authorities and their provisions (and versions, when they come). */
  law: 'Law',
  /** Stored files. */
  files: 'Files',
  /** The preset lists that some fields pick from. */
  termLists: 'Term lists',
} as const
