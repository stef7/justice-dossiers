import Image from 'next/image'

/** The app's icon, large, on the login and other full-page screens, in place of Payload's logo. */
export function Logo() {
  return <Image alt="" height={96} priority src="/icon.svg" unoptimized width={96} />
}
