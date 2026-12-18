'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { isPeek } from './shape';
import type { Peek, PeekRef } from './shape';

/**
 * Where peeks come from and where a record opens. The admin screen uses the defaults; a public
 * page would wrap its content in a `PeekSettings` provider with its own addresses.
 */
export type PeekSettingsValue = {
  /** The address peeks are fetched from: `<endpoint>/<type>/<id>`. */
  endpoint: string;
  /** Where a record opens: `<recordBase>/<type>/<id>`. */
  recordBase: string;
  /** How many peeks can be open inside one another. A link deeper than this just opens. */
  maxDepth: number;
};

const defaults: PeekSettingsValue = {
  endpoint: '/api/peek',
  maxDepth: 4,
  recordBase: '/admin/collections',
};

export const Settings = createContext<PeekSettingsValue>(defaults);
/** How many peeks this link sits inside. */
export const Depth = createContext(0);

export const PeekSettings = ({
  children,
  endpoint = defaults.endpoint,
  maxDepth = defaults.maxDepth,
  recordBase = defaults.recordBase,
}: Partial<PeekSettingsValue> & { children: ReactNode }) => {
  // The same object while the settings stay the same, so links using them don't re-render.
  const value = useMemo(
    () => ({ endpoint, maxDepth, recordBase }),
    [endpoint, maxDepth, recordBase],
  );
  return <Settings.Provider value={value}>{children}</Settings.Provider>;
};

export const recordHref = (settings: PeekSettingsValue, ref: Pick<PeekRef, 'id' | 'type'>) =>
  `${settings.recordBase}/${ref.type}/${ref.id}`;

/** Peeks already fetched on this page, so going back up a chain costs nothing. */
const fetched = new Map<string, Promise<Peek | null>>();

export const loadPeek = async (endpoint: string, ref: Pick<PeekRef, 'id' | 'type'>) => {
  const key = `${endpoint}/${ref.type}/${ref.id}`;
  let found = fetched.get(key);
  if (!found) {
    found = fetch(key, { credentials: 'same-origin' })
      .then(async (response) => {
        const body: unknown = response.ok ? await response.json() : null;
        return isPeek(body) ? body : null;
      })
      .catch(() => null);
    fetched.set(key, found);
    // A failed fetch is not kept, so the next look tries again.
    void found.then((peek) => peek ?? fetched.delete(key));
  }
  return found;
};

/** The peek at a record, once it has been fetched; `null` if there is none to show. */
export const usePeek = (ref: Pick<PeekRef, 'id' | 'type'>, wanted = true) => {
  const { endpoint } = useContext(Settings);
  const { id, type } = ref;
  const [peek, setPeek] = useState<Peek | null>();
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    void loadPeek(endpoint, { id, type }).then((found) => {
      if (current) setPeek(found);
    });
    return () => {
      current = false;
    };
  }, [endpoint, id, type, wanted]);
  return peek;
};
