import type { ServerProps } from 'payload'

import { NavGroup } from '@payloadcms/ui'
import Link from 'next/link'

type NavLink = { href: string; label: string }

const NavLinkGroup = ({ label, links }: { label: string; links: NavLink[] }) =>
  links.length === 0 ? null : (
    <NavGroup label={label}>
      {links.map(({ href, label: linkLabel }) => (
        <Link className="nav__link" href={href} key={href} prefetch={false}>
          <span className="nav__link-label">{linkLabel}</span>
        </Link>
      ))}
    </NavGroup>
  )

/**
 * The top of the side menu: Admin (people, keys and the term lists that fields pick from), then
 * the overview screens. The record types follow, under their headings (src/nav/groups). Users,
 * API keys and Terms are left out of those with `admin.group: false`, which keeps their screens,
 * so they appear here instead.
 */
export const NavLinks = ({ payload, permissions }: ServerProps) => {
  const admin = payload.config.routes.admin
  // Read access is `true`, or a `{ permission, where }` when it is limited to some records,
  // such as a person's own keys.
  const canRead = (slug: string) => {
    const read: unknown = permissions?.collections?.[slug]?.read
    return (
      read === true ||
      (typeof read === 'object' &&
        read !== null &&
        'permission' in read &&
        read.permission === true)
    )
  }
  const adminLinks = [
    { label: 'Users', slug: 'users' },
    { label: 'API keys', slug: 'payload-mcp-api-keys' },
    { label: 'Terms', slug: 'terms' },
  ]
    .filter(({ slug }) => canRead(slug))
    .map(({ label, slug }) => ({ href: `${admin}/collections/${slug}`, label }))
  return (
    <>
      <NavLinkGroup label="Admin" links={adminLinks} />
      <NavLinkGroup
        label="Overview"
        links={[
          { href: `${admin}/find`, label: 'Find' },
          { href: `${admin}/deadlines`, label: 'Deadlines' },
          { href: `${admin}/timeline`, label: 'Timeline' },
          { href: `${admin}/missing-originals`, label: 'Missing originals' },
          { href: `${admin}/mentions-not-linked`, label: 'Unclear references' },
        ]}
      />
    </>
  )
}
