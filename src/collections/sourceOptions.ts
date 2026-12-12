/**
 * The fixed choices for a source's direction and channel, with how each reads on screen.
 * Code depends on these values, so they are a fixed list rather than terms. Every screen
 * takes its labels from here, so a new value can't be added without one.
 */

/** Which way a source went. */
export const directions = {
  sent: 'Sent',
  received: 'Received',
  internal: 'Internal note',
  'between-others': 'Between others',
  published: 'Published',
} as const

export type Direction = keyof typeof directions

/** Directions that need a channel: anything sent or received. */
export const directionsWithChannel: readonly Direction[] = ['sent', 'received']

/** How a source was sent or received: its name, and how it reads in a sentence. */
export const channels = {
  email: { label: 'Email', phrase: 'by email' },
  'web-form': { label: 'Web form', phrase: 'through a web form' },
  portal: { label: 'Portal', phrase: 'through a portal' },
  'right-to-know': { label: 'Right to Know', phrase: 'through Right to Know' },
  message: { label: 'Message', phrase: 'by message' },
  phone: { label: 'Phone', phrase: 'by phone' },
  post: { label: 'Post', phrase: 'by post' },
  'in-person': { label: 'In person', phrase: 'in person' },
  publication: { label: 'Publication', phrase: 'in a publication' },
} as const

export type Channel = keyof typeof channels

/** Calls and meetings: there is often nothing to upload unless one was recorded. */
export const channelsWithoutOriginals: readonly Channel[] = ['phone', 'in-person']

/** Select options for a field, in the order listed above. */
export const optionsOf = <Value extends string>(labels: Record<Value, string>) =>
  (Object.keys(labels) as Value[]).map((value) => ({ label: labels[value], value }))

/** Each channel's name, for select options and tables. */
export const channelNames = Object.fromEntries(
  Object.entries(channels).map(([value, { label }]) => [value, label]),
) as Record<Channel, string>
