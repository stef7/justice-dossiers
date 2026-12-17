import type { AdminViewServerProps } from 'payload';

import { redirect } from 'next/navigation';

import { adminPath, viewerOf } from './ViewFrame';

/** The Missing links screen's old address, kept so old links and bookmarks still work. */
export const OldMissingLinksPath = (props: AdminViewServerProps) =>
  redirect(adminPath(viewerOf(props), '/missing-links'));
