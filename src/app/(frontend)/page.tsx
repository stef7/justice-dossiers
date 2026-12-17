import { redirect } from 'next/navigation';

// Nothing is public: the root opens the private deadlines screen, which asks for sign-in first.
export default function HomePage() {
  redirect('/admin/deadlines');
}
