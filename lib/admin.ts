import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';

/**
 * Auth boundary for everything under /admin. Layouts alone don't protect
 * server actions or route handlers, so every mutation calls this too.
 */
export async function requireStaff() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== 'admin') {
    redirect('/admin/login');
  }
  return session;
}

/** Non-redirecting variant for route handlers that should return 401 instead. */
export async function getStaffSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== 'admin') return null;
  return session;
}
