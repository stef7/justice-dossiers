import type { Config } from 'payload';

import { ICON_LINKS } from '../iconLinks';
import { APP_NAME } from './name';

/** The app's own name and icon in tab titles and link previews, in place of Payload's. */
export const ADMIN_META = {
  titleSuffix: `- ${APP_NAME}`,
  description: APP_NAME,
  // Payload's preview picture carries its own branding.
  defaultOGImageType: 'off',
  icons: ICON_LINKS,
  openGraph: { siteName: APP_NAME, title: APP_NAME, description: APP_NAME },
} as const satisfies NonNullable<Config['admin']>['meta'];
