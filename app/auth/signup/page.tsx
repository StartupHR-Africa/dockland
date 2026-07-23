import { redirect } from 'next/navigation';

// Public registration is disabled; staff accounts are created from the admin panel.
export default function LegacySignupRedirect() {
  redirect('/admin/login');
}
