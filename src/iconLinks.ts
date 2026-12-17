import type { Metadata } from 'next';

/** The site's icon files, served at its root, for the browser tab and a phone's home screen. */
export const ICON_LINKS = [
  { rel: 'icon', type: 'image/svg+xml', url: '/favicon.svg' },
  { rel: 'icon', type: 'image/png', sizes: '32x32', url: '/favicon.png' },
  { rel: 'apple-touch-icon', sizes: '180x180', url: '/favicon.apple-touch.png' },
] as const satisfies Metadata['icons'];
