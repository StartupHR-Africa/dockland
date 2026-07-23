import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

function request(path: string, cookie?: string) {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

function redirectTarget(res: Response) {
  return res.headers.get('location');
}

describe('proxy (optimistic admin gate)', () => {
  it('redirects an anonymous visitor away from /admin', () => {
    const res = proxy(request('/admin'));
    expect(res.status).toBe(307);
    expect(redirectTarget(res)).toBe('http://localhost:3000/admin/login');
  });

  it('redirects an anonymous visitor away from nested admin routes', () => {
    expect(redirectTarget(proxy(request('/admin/documents/new')))).toBe(
      'http://localhost:3000/admin/login'
    );
  });

  it('never redirects the login page itself (no redirect loop)', () => {
    const res = proxy(request('/admin/login'));
    expect(res.headers.get('location')).toBeNull();
  });

  it('lets a request with the dev session cookie through', () => {
    const res = proxy(request('/admin', 'better-auth.session_token=abc123'));
    expect(res.headers.get('location')).toBeNull();
  });

  it('lets a request with the __Secure- prefixed production cookie through', () => {
    // Over HTTPS better-auth prefixes the cookie; checking only the bare name
    // would bounce every signed-in staffer in production.
    const res = proxy(request('/admin', '__Secure-better-auth.session_token=abc123'));
    expect(res.headers.get('location')).toBeNull();
  });

  it('does not interfere with storefront routes', () => {
    expect(proxy(request('/browse')).headers.get('location')).toBeNull();
    expect(proxy(request('/')).headers.get('location')).toBeNull();
  });
});
