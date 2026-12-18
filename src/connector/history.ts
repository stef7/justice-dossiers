import type { PayloadRequest } from 'payload';

import { z } from 'zod';

import { recordTypes } from './recordTypes';

const parameters = z.object({
  id: z.number().int().describe('The id of the record.'),
  limit: z.number().int().min(1).max(100).optional().describe('How many versions to return.'),
  type: z.enum(recordTypes).describe('Which kind of record.'),
});

type Args = z.infer<typeof parameters>;

/** Every saved version of one record, newest first, as the signed-in user may see it. */
export const findHistory = async ({ id, limit = 20, type }: Args, req: PayloadRequest) => {
  const versions = await req.payload.findVersions({
    collection: type,
    limit,
    overrideAccess: false,
    req,
    sort: '-updatedAt',
    user: req.user,
    where: { parent: { equals: id } },
  });
  return {
    total: versions.totalDocs,
    versions: versions.docs.map(({ updatedAt, version }) => ({ savedAt: updatedAt, version })),
  };
};

export const historyTool = {
  name: 'findHistory',
  annotations: {
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
    readOnlyHint: true,
  },
  description:
    'List every saved version of one record, newest first. Use it to see what a record said before it was changed.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest) => ({
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(await findHistory(parameters.parse(args), req)),
      },
    ],
  }),
  parameters: parameters.shape,
};
