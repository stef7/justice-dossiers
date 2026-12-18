import type { Endpoint, PayloadRequest } from 'payload';

import { peek } from './peek';

/**
 * `GET /api/peek/<type>/<id>`: the peek at one record, as the person asking may see it.
 *
 * Whether anyone may see a record is decided only by the record type's own access rules, so the
 * same address can serve a public page once some records are marked public, with no change here.
 * Anything not found or not allowed gets the same bare 404.
 */
export const peekEndpoint: Endpoint = {
  path: '/peek/:type/:id',
  method: 'get',
  handler: async (req: PayloadRequest) => {
    const found = await peek(
      { payload: req.payload, user: req.user },
      req.routeParams?.['type'],
      req.routeParams?.['id'],
    );
    // A peek is about one person's view of a case: no shared cache may keep it.
    const headers = { 'cache-control': 'private, no-store' };
    return found
      ? Response.json(found, { headers })
      : Response.json({ error: 'Not found.' }, { headers, status: 404 });
  },
};
