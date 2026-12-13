import type { ServerProps } from 'payload'

import { NavGroup } from '@payloadcms/ui'
import Link from 'next/link'

/** Links to the overview screens, above the record types in the side menu. */
export const NavLinks = ({ payload }: ServerProps) => {
  const admin = payload.config.routes.admin
  return (
    <NavGroup label="Overview">
      {[
        { href: `${admin}/find`, label: 'Find' },
        { href: `${admin}/deadlines`, label: 'What’s due' },
        { href: `${admin}/timeline`, label: 'Timeline' },
        { href: `${admin}/missing-originals`, label: 'Missing originals' },
        { href: `${admin}/mentions-not-linked`, label: 'Mentions not linked' },
      ].map(({ href, label }) => (
        <Link className="nav__link" href={href} key={href} prefetch={false}>
          <span className="nav__link-label">{label}</span>
        </Link>
      ))}
    </NavGroup>
  )
}
