import { z } from 'zod'

/**
 * An upload grant: permission to upload one exact file, to given cases, as one person, until it
 * expires. It is signed with the app's secret and carried in the upload link, so the app keeps no
 * record of it. The SHA-256 locks it to one file, and once that file is stored a second upload is
 * refused as a duplicate, so each grant works once.
 */
export type UploadGrant = {
  /** Description of the file. */
  alt: string
  /** The cases the file belongs to. */
  cases: number[]
  /** When the grant stops working, in seconds since 1970. */
  expires: number
  filename: string
  mimeType: string
  /** SHA-256 of the file, as 64 lowercase hex characters. */
  sha256: string
  /** The file's size in bytes. */
  size: number
  /** The person the file is stored as. */
  user: number
}

/** The grant's shape, checked again when a link comes back. */
const grantSchema = z.object({
  alt: z.string(),
  cases: z.array(z.number()),
  expires: z.number(),
  filename: z.string(),
  mimeType: z.string(),
  sha256: z.string(),
  size: z.number(),
  user: z.number(),
}) satisfies z.ZodType<UploadGrant>

/** How long an upload link works. */
export const grantLifetimeSeconds = 15 * 60

const encoder = new TextEncoder()

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCodePoint(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/u, '')

const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> | undefined => {
  if (!/^[A-Za-z0-9_-]*$/u.test(text)) return undefined
  try {
    const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
    return Uint8Array.from(binary, (char) => char.codePointAt(0) ?? 0)
  } catch {
    return undefined
  }
}

/** A signing key for upload grants only, so a grant can never pass for anything else signed with the secret. */
const signingKey = async (secret: string) =>
  crypto.subtle.importKey(
    'raw',
    encoder.encode(`upload-grant\u0000${secret}`),
    { hash: 'SHA-256', name: 'HMAC' },
    false,
    ['sign', 'verify'],
  )

export const signGrant = async (grant: UploadGrant, secret: string): Promise<string> => {
  const body = toBase64Url(encoder.encode(JSON.stringify(grant)))
  const signature = await crypto.subtle.sign('HMAC', await signingKey(secret), encoder.encode(body))
  return `${body}.${toBase64Url(new Uint8Array(signature))}`
}

/** The grant a token carries, or undefined if it is forged, altered, malformed or expired. */
export const verifyGrant = async (
  token: string,
  secret: string,
  now = Date.now(),
): Promise<UploadGrant | undefined> => {
  const [body, signature, ...rest] = token.split('.')
  if (!body || !signature || rest.length > 0) return undefined
  const signatureBytes = fromBase64Url(signature)
  if (!signatureBytes) return undefined
  // crypto.subtle.verify compares in constant time.
  const valid = await crypto.subtle.verify(
    'HMAC',
    await signingKey(secret),
    signatureBytes,
    encoder.encode(body),
  )
  if (!valid) return undefined
  const bodyBytes = fromBase64Url(body)
  if (!bodyBytes) return undefined
  const parsed = grantSchema.safeParse(JSON.parse(new TextDecoder().decode(bodyBytes)))
  if (!parsed.success) return undefined
  const grant = parsed.data
  return grant.expires * 1000 > now ? grant : undefined
}
