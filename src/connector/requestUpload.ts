import type { PayloadRequest } from 'payload';

import { z } from 'zod';

import { isOwner } from '../access/owner';
import { grantLifetimeSeconds, signGrant } from '../uploads/grant';
import { relationId } from '../db/relationId';
import { maxUploadBytes } from '../uploads/endpoint';

const parameters = z.object({
  alt: z.string().min(1).describe('A short description of the file.'),
  cases: z.array(z.number().int()).min(1).describe('The ids of the cases the file belongs to.'),
  filename: z.string().min(1).describe('The file name, with its extension.'),
  mimeType: z.string().min(1).describe('The MIME type, such as application/pdf.'),
  sha256: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/u)
    .describe('SHA-256 of the file, as 64 hex characters.'),
  size: z.number().int().describe('The file size in bytes.'),
});

type Args = z.infer<typeof parameters>;

const reply = (body: object, isError = false) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(body) }],
  ...(isError ? { isError: true } : {}),
});

/** Quote a value for a POSIX shell. */
const shellQuote = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`;

type User = NonNullable<PayloadRequest['user']>;

/** Why the upload would be refused before any bytes are sent: its size, or a case not the user's. */
const refusal = (args: Args, user: User) => {
  // A byte count, not a collection's size, so a negative one is refused too.
  const bytes = args.size;
  if (bytes < 1 || bytes > maxUploadBytes) {
    return `Files of 1 to ${maxUploadBytes} bytes can be uploaded; this one is ${bytes}.`;
  }
  if (isOwner(user)) return;
  const mine =
    user.collection === 'users' ? (user.cases ?? []).map((row) => relationId(row.case)) : [];
  const notMine = args.cases.filter((id) => !mine.some((own) => String(own) === String(id)));
  return notMine.length > 0 ? `You can't add files to case ${notMine.join(', ')}.` : undefined;
};

/** The answer when this exact file is already stored: its id, or why it can't be used. */
const storedCopy = async (sha256: string, req: PayloadRequest, user: User) => {
  const { docs } = await req.payload.find({
    collection: 'media',
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    user,
    where: { sha256: { equals: sha256 } },
  });
  const [doc] = docs;
  if (doc) {
    return reply({
      alreadyStored: { filename: doc.filename, id: doc.id, sha256 },
      note: 'This file is already stored. Link it to the source by this id instead of uploading it.',
    });
  }
  const { totalDocs } = await req.payload.count({
    collection: 'media',
    req,
    trash: true,
    where: { sha256: { equals: sha256 } },
  });
  if (totalDocs === 0) return;
  return reply(
    {
      error:
        'This file is already stored, but in the trash or in a case you cannot see. Ask an owner to restore it or add it to your case.',
    },
    true,
  );
};

/** A signed link that uploads this one file, with a curl command that sends it. */
const uploadLink = async (args: Args, sha256: string, req: PayloadRequest, user: User) => {
  const expires = Math.floor(Date.now() / 1000) + grantLifetimeSeconds;
  const token = await signGrant(
    {
      alt: args.alt,
      cases: args.cases,
      expires,
      filename: args.filename,
      mimeType: args.mimeType,
      sha256,
      size: args.size,
      user: user.id,
    },
    req.payload.secret,
  );
  const uploadUrl = `${req.origin}/api/uploads/${token}`;
  return reply({
    curl: [
      'curl --fail-with-body -sS -X PUT',
      `-H ${shellQuote(`Content-Type: ${args.mimeType}`)}`,
      `--data-binary @${shellQuote(args.filename)}`,
      shellQuote(uploadUrl),
    ].join(' '),
    expiresAt: new Date(expires * 1000).toISOString(),
    method: 'PUT',
    note: 'Send the whole file as the request body, from the folder that holds it. The reply gives the stored file id to link from a source. The link works for this file only, once.',
    ifRefused:
      'The app sits behind Cloudflare Access. If the PUT gets a sign-in page, a redirect or a Cloudflare error instead of JSON from the app, this environment is not allowed past Access: stop, and tell the person which environment you are in, rather than retrying.',
    uploadUrl,
  });
};

/**
 * Hand out a link that uploads one exact file. Checks up front what the upload would be refused
 * for, so a large file isn't sent only to be turned away.
 */
export const requestUpload = async (args: Args, req: PayloadRequest) => {
  const user = req.user;
  if (!user) return reply({ error: 'Not signed in.' }, true);
  const refused = refusal(args, user);
  if (refused !== undefined) return reply({ error: refused }, true);
  const sha256 = args.sha256.toLowerCase();
  return (await storedCopy(sha256, req, user)) ?? (await uploadLink(args, sha256, req, user));
};

export const requestUploadTool = {
  name: 'requestUpload',
  annotations: {
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false,
    readOnlyHint: false,
  },
  description: `Get a link to upload one file of up to ${maxUploadBytes} bytes straight into the app, for a file you can reach from a code sandbox or terminal. Work out its size and SHA-256 first. Send it with the returned curl command (a PUT of the raw bytes) within 15 minutes; the reply gives the stored file's id, for a source's file field. If the file is already stored, you get its id instead of a link.`,
  handler: async (args: Record<string, unknown>, req: PayloadRequest) =>
    requestUpload(parameters.parse(args), req),
  parameters: parameters.shape,
};
