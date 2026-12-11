import type { ServerProps } from 'payload'

import { NavGroup } from '@payloadcms/ui'
import Link from 'next/link'

/** Links to the deadline, timeline and missing-originals screens, above the record types in the side menu. */
export const NavLinks = ({ payload }: ServerProps) => {
  const admin = payload.config.routes.admin
  return (
    <NavGroup label="Overview">
      {[
        { href: `${admin}/deadlines`, label: 'Deadlines' },
        { href: `${admin}/timeline`, label: 'Timeline' },
        { href: `${admin}/missing-originals`, label: 'Missing originals' },
      ].map(({ href, label }) => (
        <Link className="nav__link" href={href} key={href} prefetch={false}>
          <span className="nav__link-label">{label}</span>
        </Link>
      ))}
    </NavGroup>
  )
}
