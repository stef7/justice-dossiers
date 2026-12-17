import { ValidationError } from 'payload';
import type { Endpoint, PayloadRequest } from 'payload';

import { sha256Hex } from '../files/sha256';
import { verifyGrant } from './grant';

/**
 * The largest file an upload link takes. Cloudflare accepts request bodies up to 100 MB, but a
 * Worker has 128 MB of memory and the whole file is held in memory while it is checked and stored.
 */
export const maxUploadBytes = 50 * 1024 * 1024;

const json = (status: number, body: object) => Response.json(body, { status });

/**
 * Store one file sent with `PUT /api/uploads/<token>`.
 *
 * This path sits outside Cloudflare Access, so the signed grant in the link is the only thing
 * that lets a request in. Anything without a valid grant gets a bare 404, as if nothing were here.
 */
const upload = async (req: PayloadRequest) => {
  const token = req.routeParams?.['token'];
  if (typeof token !== 'string') return json(404, { error: 'Not found.' });
  const grant = await verifyGrant(token, req.payload.secret);
  if (!grant) return json(404, { error: 'Not found.' });

  const declared = Number(req.headers.get('content-length'));
  if (declared && declared !== grant.size) {
    return json(400, { error: `The upload link is for a file of ${grant.size} bytes.` });
  }
  const data = Buffer.from((await req.arrayBuffer?.()) ?? new ArrayBuffer(0));
  if (data.length !== grant.size) {
    return json(400, {
      error: `Received ${data.length} bytes; the upload link is for a file of ${grant.size} bytes.`,
    });
  }
  if ((await sha256Hex(data)) !== grant.sha256) {
    return json(400, { error: 'The file does not match the SHA-256 the upload link is for.' });
  }

  const user = await req.payload.findByID({
    collection: 'users',
    depth: 0,
    disableErrors: true,
    id: grant.user,
    overrideAccess: true,
    req,
  });
  if (!user) return json(404, { error: 'Not found.' });

  try {
    const media = await req.payload.create({
      collection: 'media',
      data: { alt: grant.alt, case: grant.cases },
      file: { data, mimetype: grant.mimeType, name: grant.filename, size: data.length },
      overrideAccess: false,
      req,
      user: { ...user, collection: 'users' },
    });
    return json(201, { filename: media.filename, id: media.id, sha256: media.sha256 });
  } catch (error) {
    if (error instanceof ValidationError) {
      return json(409, { error: error.message, fields: error.data.errors });
    }
    throw error;
  }
};

export const uploadEndpoint: Endpoint = { handler: upload, method: 'put', path: '/uploads/:token' };
