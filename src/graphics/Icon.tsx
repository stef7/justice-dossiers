import Image from 'next/image'

/** The app's icon in the admin nav, in place of Payload's. Decorative: the nav names the app. */
export function Icon() {
  return <Image alt="" height={28} src="/icon.svg" unoptimized width={28} />
}
