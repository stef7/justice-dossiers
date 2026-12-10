import type { ReactNode } from 'react'

export const metadata = {
  robots: { index: false, follow: false },
  title: 'Dossiers',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-AU">
      <body>{children}</body>
    </html>
  )
}
