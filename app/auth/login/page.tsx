import { redirect } from 'next/navigation';

// Buyer accounts no longer exist — sign-in is staff-only.
export default function LegacyLoginRedirect() {
  redirect('/admin/login');
}
