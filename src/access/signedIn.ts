import type { Access } from 'payload'

/**
 * Only a signed-in person may do this. Nothing is public by default.
 * A connector key is not a person: it must act through the user it belongs to.
 */
export const signedIn: Access = ({ req }) => req.user?.collection === 'users'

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
