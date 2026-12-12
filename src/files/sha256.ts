/** SHA-256 of some bytes, as 64 lowercase hex characters. Works on Workers and in Node. */
export const sha256Hex = async (bytes: Uint8Array): Promise<string> => {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- uploaded files are never in shared memory, so this holds without copying the file.
  const digest = await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
