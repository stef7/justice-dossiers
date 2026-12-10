import type { PayloadRequest } from 'payload'

/** An owner sees and edits every case, and decides who else can. */
export const isOwner = (user: PayloadRequest['user']): boolean =>
  Boolean(user && user.collection === 'users' && user.allCases)
