import type { Payload, PayloadRequest } from 'payload'

import { labelFields, peekRecords, selfRef } from './records'
import { isPeekType, type Peek } from './shape'

/** Who is looking. A peek is found with their access, exactly as the record itself would be. */
export type PeekViewer = { payload: Payload; user: PayloadRequest['user'] }

/**
 * The peek at one record, or nothing if there is no such record or the viewer may not read it.
 * The two look the same, so a peek never tells anyone that a hidden record exists.
 */
export const peek = async (
  { payload, user }: PeekViewer,
  type: unknown,
  id: unknown,
): Promise<Peek | undefined> => {
  const number = Number(id)
  if (!isPeekType(type) || !Number.isSafeInteger(number) || number < 1) return undefined
  const { build, select } = peekRecords[type]
  const doc = await payload
    .findByID({
      collection: type,
      depth: 1,
      disableErrors: true,
      id: number,
      overrideAccess: false,
      // Related records are fetched with the same access, and only the fields that name them.
      populate: labelFields,
      select: { ...select, ...labelFields[type] },
      user,
    })
    .catch(() => null)
  if (!doc) return undefined
  return { ref: selfRef(type, doc as never), ...build(doc as never, payload) }
}
