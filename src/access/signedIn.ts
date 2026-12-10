import type { Access } from 'payload'

/** Only a signed-in user may do this. Nothing is public by default. */
export const signedIn: Access = ({ req }) => Boolean(req.user)

export const signedInOnly = {
  create: signedIn,
  delete: signedIn,
  read: signedIn,
  readVersions: signedIn,
  update: signedIn,
}
