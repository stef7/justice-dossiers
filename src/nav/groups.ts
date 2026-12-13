/**
 * The side menu's headings for the record types, by kind. Users, API keys and Terms (the preset
 * lists that fields pick from) are set-up, not records: they sit under Admin (src/views/NavLinks). Headings appear in the order of the
 * first collection in each, as listed in payload.config.ts.
 */
export const navGroups = {
  /** A case and what happens in it: matters, the sources that record it, deadlines, files. */
  caseWork: 'Case work',
  /** Who is involved: people and the bodies they act for. */
  parties: 'Parties',
  /** The law cited: authorities and their provisions (and versions, when they come). */
  law: 'Law',
} as const
