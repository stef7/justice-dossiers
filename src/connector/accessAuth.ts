import type { MCPAccessSettings } from '@payloadcms/plugin-mcp';
import { APIError, UnauthorizedError } from 'payload';
import type { PayloadRequest } from 'payload';

import { accessEmail, accessFromEnv, verifyAccess } from '../auth/access';
import type { AccessOptions } from '../auth/access';

export type { AccessOptions };

type GetDefault = (overrideApiKey?: null | string) => Promise<MCPAccessSettings>;

/** The header a connector carries its key in. claude.ai's connector settings offer it by name. */
export const keyHeader = 'x-api-key';

/**
 * Signed in, but not allowed. A 403 rather than a 401, because a 401 tells an OAuth client such as
 * claude.ai to sign in again, which cannot help and would loop.
 */
const refuse = (message: string) => new APIError(message, 403, null, true);

/**
 * Decides who a connector acts as, and what it may do.
 *
 * Behind Cloudflare Access, a request carries Access's signed token. For claude.ai that names the
 * person who signed in through Access's OAuth; for a service token it names no person. The
 * connector's key, sent in the `x-api-key` header, picks the key record whose permissions apply,
 * so each connector can be given its own key. When Access names a person, the key must be one of
 * theirs: a key alone, or someone else's key, gets nobody in.
 *
 * Without Access (development and tests) the key alone decides, as `x-api-key` or
 * `Authorization: Bearer`.
 */
export const accessAuth =
  (options: () => AccessOptions | undefined = accessFromEnv) =>
  async (req: PayloadRequest, getDefault: GetDefault) => {
    const key = req.headers.get(keyHeader)?.trim() || null;
    const claims = await verifyAccess(req.headers, options());
    if (claims === undefined) return getDefault(key);
    if (claims === null) throw new UnauthorizedError();

    if (!key) throw refuse(`Add the connector's key in an "${keyHeader}" header.`);
    const settings = await getDefault(key).catch(() => {
      throw refuse(`The key in "${keyHeader}" is not a current connector key.`);
    });

    const email = accessEmail(claims);
    const owner = settings.user;
    const ownerEmail = owner.collection === 'users' ? owner.email : undefined;
    if (email && ownerEmail?.toLowerCase() !== email) {
      throw refuse(`The key in "${keyHeader}" belongs to another account.`);
    }
    return settings;
  };
