import type { Access } from 'payload';

import { withAudience } from './audience';
import { isOwner } from './owner';

/**
 * Only a signed-in person may do this. Nothing is public by default.
 * A connector key is not a person: it must act through the user it belongs to.
 */
export const signedIn: Access = ({ req }) => req.user?.collection === 'users';

/** Only an owner may do this. */
export const ownerOnly: Access = ({ req }) => isOwner(req.user);

/**
 * Anyone signed in may move a record to the trash. Only an owner may delete it
 * for good, because that erases its history. When trashing, `data.deletedAt` is set.
 */
export const trashOrOwner: Access = (args) =>
  Boolean(signedIn(args)) && (isTrashing(args.data) || isOwner(args.req.user));

const isTrashing = (data: unknown) =>
  typeof data === 'object' && data !== null && 'deletedAt' in data && Boolean(data.deletedAt);

/**
 * A fresh set of rules for one collection. It is a function because plugins
 * change a collection's rules in place: a shared object would leak one
 * collection's restrictions into every other.
 *
 * `shared` records are used by every case, so only an owner may delete them at all.
 * `audience` records can be marked core, and are then hidden from everyone outside the
 * case's core group, in their history too.
 */
export const signedInOnly = ({ audience = false, shared = false } = {}) => {
  const narrow = (rule: Access, version = false) =>
    audience ? withAudience(rule, { version }) : rule;
  return {
    create: signedIn,
    delete: narrow(shared ? ownerOnly : trashOrOwner),
    read: narrow(signedIn),
    readVersions: narrow(signedIn, true),
    update: narrow(signedIn),
  };
};
