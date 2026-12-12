import { getPayload } from 'payload'
import type { Payload } from 'payload'

import config from '@/payload.config'

let cached: Promise<Payload> | undefined

/** One Payload instance for the whole test run, against the throwaway test database. */
export const testPayload = async (): Promise<Payload> =>
  (cached ??= config.then(async (c) => getPayload({ config: c })))
