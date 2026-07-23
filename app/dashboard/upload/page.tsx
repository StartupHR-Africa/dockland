import { redirect } from 'next/navigation';

// Uploads are staff-only now, from the admin panel.
export default function LegacyUploadRedirect() {
  redirect('/admin/documents/new');
}
