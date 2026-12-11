import type { ServerProps } from 'payload'

import { NavGroup } from '@payloadcms/ui'
import Link from 'next/link'

/** Links to the screens made for reading cases, above the record types in the side menu. */
export const NavLinks = ({ payload }: ServerProps) => {
  const admin = payload.config.routes.admin
  return (
    <NavGroup label="Overview">
      {[{ href: `${admin}/deadlines`, label: 'Deadlines' }].map(({ href, label }) => (
        <Link className="nav__link" href={href} key={href} prefetch={false}>
          <span className="nav__link-label">{label}</span>
        </Link>
      ))}
    </NavGroup>
  )
}
