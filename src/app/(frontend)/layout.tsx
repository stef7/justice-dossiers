import type { ReactNode } from 'react';

import { ICON_LINKS } from '@/iconLinks';

export const metadata = {
  icons: ICON_LINKS,
  robots: { index: false, follow: false },
  title: 'Dossiers',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-AU">
      <body>{children}</body>
    </html>
  );
}
