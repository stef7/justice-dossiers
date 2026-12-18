import { LogOutIcon, Logout } from '@payloadcms/ui';

/**
 * Cloudflare's address that ends the person's Access session. Access keeps one session for every
 * application behind it, so this signs them out of all of those, not only this one.
 */
const ACCESS_LOGOUT = '/cdn-cgi/access/logout';

/**
 * The Log out button. In production Cloudflare Access signs every request in, so Payload's own
 * logout returns straight to the dashboard; the button ends the Access session instead.
 * Development and tests sign in with a password, so they keep Payload's button.
 */
export const AccessLogout = () =>
  process.env.NODE_ENV === 'production' ? (
    // A plain link: the browser must leave the app for Cloudflare's address.
    <a aria-label="Log out" className="nav__log-out" href={ACCESS_LOGOUT} title="Log out">
      <LogOutIcon />
    </a>
  ) : (
    <Logout />
  );
