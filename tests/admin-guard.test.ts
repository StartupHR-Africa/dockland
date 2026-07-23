import { describe, it, expect, vi, beforeEach } from 'vitest';

const getSession = vi.fn();
const redirect = vi.fn((path: string) => {
  // next/navigation's redirect throws to halt rendering; mimic that so a
  // guard that forgets to `return` still can't fall through to the body.
  throw new Error(`NEXT_REDIRECT:${path}`);
});

vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('next/navigation', () => ({ redirect }));
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession } } }));

const { requireStaff, getStaffSession } = await import('@/lib/admin');

const STAFF = { session: { id: 's1' }, user: { id: 'u1', role: 'admin' } };

beforeEach(() => vi.clearAllMocks());

describe('requireStaff', () => {
  it('returns the session for a signed-in admin', async () => {
    getSession.mockResolvedValue(STAFF);
    await expect(requireStaff()).resolves.toEqual(STAFF);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('redirects an anonymous caller to the staff login', async () => {
    getSession.mockResolvedValue(null);
    await expect(requireStaff()).rejects.toThrow('NEXT_REDIRECT:/admin/login');
  });

  it('redirects a signed-in user whose role is not admin', async () => {
    // Defence in depth: role is plain text in Postgres, so a stray row with
    // a legacy 'buyer' role must not reach the admin panel.
    getSession.mockResolvedValue({ session: { id: 's1' }, user: { id: 'u1', role: 'buyer' } });
    await expect(requireStaff()).rejects.toThrow('NEXT_REDIRECT:/admin/login');
  });

  it('redirects a user with no role at all', async () => {
    getSession.mockResolvedValue({ session: { id: 's1' }, user: { id: 'u1' } });
    await expect(requireStaff()).rejects.toThrow('NEXT_REDIRECT:/admin/login');
  });
});

describe('getStaffSession', () => {
  it('returns the session for an admin', async () => {
    getSession.mockResolvedValue(STAFF);
    await expect(getStaffSession()).resolves.toEqual(STAFF);
  });

  it('returns null instead of redirecting, for route handlers', async () => {
    getSession.mockResolvedValue(null);
    await expect(getStaffSession()).resolves.toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('returns null for a non-admin role', async () => {
    getSession.mockResolvedValue({ session: {}, user: { id: 'u1', role: 'buyer' } });
    await expect(getStaffSession()).resolves.toBeNull();
  });
});
