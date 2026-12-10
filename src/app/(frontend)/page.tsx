import { redirect } from 'next/navigation'

// Nothing is public yet: the root goes straight to the private admin screen.
export default function HomePage() {
  redirect('/admin')
}
