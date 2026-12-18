import type { Payload, PayloadRequest } from 'payload';

import { peekRecords } from './records';
import { isPeekType } from './shape';
import type { Peek } from './shape';

/** Who is looking. A peek is found with their access, exactly as the record itself would be. */
export type PeekViewer = { payload: Payload; user: PayloadRequest['user'] };

/**
 * The peek at one record, or nothing if there is no such record or the viewer may not read it.
 * The two look the same, so a peek never tells anyone that a hidden record exists.
 */
// oxlint-disable-next-line local/no-explicit-return-type -- the peek endpoint sends this to the browser, which reads it as a Peek
export const peek = async (
  { payload, user }: PeekViewer,
  type: unknown,
  id: unknown,
): Promise<Peek | undefined> => {
  const number = Number(id);
  if (!isPeekType(type) || !Number.isSafeInteger(number) || number < 1) return undefined;
  return peekRecords[type].find({ payload, user }, number);
};
