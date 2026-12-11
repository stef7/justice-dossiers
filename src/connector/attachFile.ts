import { type PayloadRequest, ValidationError } from 'payload'
import { z } from 'zod'

import { sha256Hex } from '../files/sha256'

/**
 * The largest file the connector takes, decoded. An assistant has to copy a file out in full as
 * base64, which is only reliable for small files; larger ones go through the admin screen.
 */
export const maxAttachBytes = 1024 * 1024

const base64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/

type Args = {
  alt: string
  cases: number[]
  contentBase64?: string
  contentText?: string
  filename: string
  mimeType: string
  sha256?: string
}

const reply = (body: object, isError = false) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(body) }],
  ...(isError ? { isError: true } : {}),
})

/** The file's bytes, from base64 or from text stored as UTF-8, or an error to send back. */
const decode = ({ contentBase64, contentText }: Args): Buffer | string => {
  if ((contentBase64 === undefined) === (contentText === undefined)) {
    return 'Give exactly one of contentBase64 or contentText. Nothing was saved.'
  }
  if (contentText !== undefined) return Buffer.from(contentText, 'utf8')
  const content = (contentBase64 ?? '').replace(/\s+/g, '')
  if (!base64.test(content)) return 'contentBase64 is not valid base64. Nothing was saved.'
  return Buffer.from(content, 'base64')
}

/**
 * Store a small file sent as base64, or a text file sent as text, with the same checks and access
 * rules as the admin screen.
 */
export const attachFile = async (args: Args, req: PayloadRequest) => {
  const data = decode(args)
  if (typeof data === 'string') return reply({ error: data }, true)
  if (data.length === 0) return reply({ error: 'The file is empty. Nothing was saved.' }, true)
  if (data.length > maxAttachBytes) {
    return reply(
      {
        error: `The file is ${data.length} bytes; the connector takes at most ${maxAttachBytes}. Use requestUpload instead.`,
      },
      true,
    )
  }
  if (args.sha256 && (await sha256Hex(data)) !== args.sha256.toLowerCase()) {
    return reply(
      {
        error:
          'The decoded file does not match the sha256 given, so the copy was not exact. Nothing was saved.',
      },
      true,
    )
  }

  try {
    const media = await req.payload.create({
      collection: 'media',
      data: { alt: args.alt, case: args.cases },
      file: { data, mimetype: args.mimeType, name: args.filename, size: data.length },
      overrideAccess: false,
      req,
      user: req.user,
    })
    return reply({
      filename: media.filename,
      filesize: media.filesize,
      id: media.id,
      sha256: media.sha256,
    })
  } catch (error) {
    if (error instanceof ValidationError) {
      return reply({ error: error.message, fields: error.data.errors }, true)
    }
    return reply({ error: error instanceof Error ? error.message : String(error) }, true)
  }
}

export const attachFileTool = {
  name: 'attachFile',
  annotations: {
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false,
    readOnlyHint: false,
  },
  description: `Store a small file (at most ${maxAttachBytes} bytes) so a source can link to it: send a text file (such as .txt, .eml, .csv or .md) as contentText, stored as UTF-8 exactly as given, and anything else as contentBase64. The same file cannot be stored twice: if it is already stored, find it with findMedia by sha256 instead. Give sha256 whenever you can work it out, so a copy that is not exact is refused. For larger files, use requestUpload.`,
  handler: async (args: Record<string, unknown>, req: PayloadRequest) =>
    attachFile(args as Args, req),
  parameters: z.object({
    alt: z.string().min(1).describe('A short description of the file.'),
    cases: z.array(z.number().int()).min(1).describe('The ids of the cases the file belongs to.'),
    contentBase64: z
      .string()
      .min(1)
      .optional()
      .describe('The whole file, base64-encoded. Give this or contentText.'),
    contentText: z
      .string()
      .min(1)
      .optional()
      .describe(
        'The whole of a text file, exactly as written, line endings included; stored as UTF-8. Give this or contentBase64.',
      ),
    filename: z.string().min(1).describe('The file name, with its extension.'),
    mimeType: z.string().min(1).describe('The MIME type, such as application/pdf.'),
    sha256: z
      .string()
      .regex(/^[0-9a-fA-F]{64}$/)
      .optional()
      .describe('SHA-256 of the original file, as 64 hex characters.'),
  }).shape,
}
