import type { Access } from 'payload'

/** Only a signed-in user may do this. Nothing is public by default. */
export const signedIn: Access = ({ req }) => Boolean(req.user)

/**
 * A fresh set of rules for one collection. It is a function because plugins
 * change a collection's rules in place: a shared object would leak one
 * collection's restrictions into every other.
 */
export const signedInOnly = () => ({
  create: signedIn,
  delete: signedIn,
  read: signedIn,
  readVersions: signedIn,
  update: signedIn,
})
