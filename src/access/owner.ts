import type { PayloadRequest } from 'payload';

/** An owner sees and edits every case, and decides who else can. */
export const isOwner = (user: PayloadRequest['user']) =>
  Boolean(user && user.collection === 'users' && user.allCases);
