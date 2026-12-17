'use client';
import { useState } from 'react';

import { APP_NAME } from './name';

/**
 * The site's own icon, served at its root (see src/iconLinks.ts), in place of Payload's.
 * Where the site has no icon file, as on a local machine, nothing is drawn.
 */
const SiteIcon = () => {
  const [missing, setMissing] = useState(false);
  if (missing) return null;
  return (
    // A plain img: the file is served beside the app, not built into it.
    // oxlint-disable-next-line nextjs/no-img-element
    <img alt="" className="brand-icon" onError={() => setMissing(true)} src="/favicon.svg" />
  );
};

/** The small icon at the top of the side menu. */
export const Icon = () => <SiteIcon />;

/** The icon and name on the login screen. */
export const Logo = () => (
  <span className="brand-logo">
    <SiteIcon />
    {APP_NAME}
  </span>
);
