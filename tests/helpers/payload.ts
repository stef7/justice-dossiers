import { getPayload } from 'payload'
import type { Payload } from 'payload'

import config from '@/payload.config'

let cached: Promise<Payload> | undefined

/** One Payload instance for the whole test run, against the throwaway test database. */
export const testPayload = (): Promise<Payload> =>
  (cached ??= config.then((c) => getPayload({ config: c })))
