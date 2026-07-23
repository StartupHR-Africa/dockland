import { redirect } from 'next/navigation';

// The buyer dashboard was removed; /dashboard now means the staff admin panel.
export default function LegacyDashboardRedirect() {
  redirect('/admin');
}
