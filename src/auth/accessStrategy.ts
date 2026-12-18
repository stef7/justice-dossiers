import type { AuthStrategy } from 'payload';

import { accessEmail, accessFromEnv, verifyAccess } from './access';
import type { AccessOptions } from './access';

/**
 * Signs people in with Cloudflare Access instead of a password.
 *
 * Access already checked who the person is before the request reached the app. This loads the
 * account with the email Access vouched for. Nobody gets an account by passing Access alone: an
 * owner must have added them, so the Access policy and the account list are two separate gates.
 */
export const accessStrategy = (options: () => AccessOptions | undefined = accessFromEnv) =>
  ({
    name: 'cloudflare-access',
    authenticate: async ({ headers, payload }) => {
      const email = accessEmail(await verifyAccess(headers, options()));
      if (!email) return { user: null };
      const { docs } = await payload.find({
        collection: 'users',
        depth: 0,
        limit: 1,
        overrideAccess: true,
        pagination: false,
        where: { email: { equals: email } },
      });
      const user = docs[0];
      return {
        user: user ? { ...user, _strategy: 'cloudflare-access', collection: 'users' } : null,
      };
    },
  }) satisfies AuthStrategy;
