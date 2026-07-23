import { NextRequest, NextResponse } from 'next/server';

/**
 * Optimistic redirect only: no session cookie → straight to /admin/login
 * without rendering. Real enforcement is requireStaff() in the admin layout,
 * every server action, and every mutation route handler.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    // Over HTTPS better-auth prefixes the cookie with __Secure- , so checking
    // only the bare name would bounce every signed-in staffer in production.
    const hasSession =
      request.cookies.has('better-auth.session_token') ||
      request.cookies.has('__Secure-better-auth.session_token');
    if (!hasSession) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
