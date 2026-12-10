import type { Access } from 'payload'

import { isOwner } from './owner'

/**
 * Only a signed-in person may do this. Nothing is public by default.
 * A connector key is not a person: it must act through the user it belongs to.
 */
export const signedIn: Access = ({ req }) => req.user?.collection === 'users'

/** Only an owner may do this. */
export const ownerOnly: Access = ({ req }) => isOwner(req.user)

/**
 * Anyone signed in may move a record to the trash. Only an owner may delete it
 * for good, because that erases its history. When trashing, `data.deletedAt` is set.
 */
export const trashOrOwner: Access = (args) =>
  Boolean(signedIn(args)) && (Boolean(args.data?.deletedAt) || isOwner(args.req.user))

/**
 * A fresh set of rules for one collection. It is a function because plugins
 * change a collection's rules in place: a shared object would leak one
 * collection's restrictions into every other.
 *
 * `shared` records are used by every case, so only an owner may delete them at all.
 */
export const signedInOnly = ({ shared = false } = {}) => ({
  create: signedIn,
  delete: shared ? ownerOnly : trashOrOwner,
  read: signedIn,
  readVersions: signedIn,
  update: signedIn,
})
