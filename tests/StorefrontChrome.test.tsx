/**
 * @vitest-environment jsdom
 *
 * The storefront is account-free: buyers check out as guests. These tests are
 * a regression net for buyer-facing sign-in / sign-up affordances and for
 * links to routes that no longer exist.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HRDocument } from '@/types';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const { default: Navbar } = await import('@/components/Navbar');
const { default: Footer } = await import('@/components/Footer');
const { default: DocumentCard } = await import('@/components/DocumentCard');

/** Every href rendered by a component. */
function hrefs(container: HTMLElement) {
  return [...container.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')!);
}

const DEAD_ROUTES = ['/auth/login', '/auth/signup', '/dashboard', '/dashboard/upload'];

describe('Navbar', () => {
  it('shows no buyer Sign In or Get Started affordance', () => {
    render(<Navbar />);
    expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
    expect(screen.queryByText('Get Started')).not.toBeInTheDocument();
  });

  it('links to no removed buyer route', () => {
    const { container } = render(<Navbar />);
    for (const href of hrefs(container)) {
      expect(DEAD_ROUTES).not.toContain(href);
    }
  });

  it('offers a browse call-to-action instead', () => {
    render(<Navbar />);
    expect(screen.getAllByRole('link', { name: /Browse Documents/ }).length).toBeGreaterThan(0);
  });

  it('keeps the category dropdown working', async () => {
    const user = userEvent.setup();
    render(<Navbar />);
    const toggle = screen.getByRole('button', { name: /Categories/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Onboarding' })).toHaveAttribute(
      'href',
      '/browse?category=Onboarding'
    );
  });

  it('url-encodes category names containing slashes and spaces', async () => {
    const user = userEvent.setup();
    render(<Navbar />);
    await user.click(screen.getByRole('button', { name: /Categories/ }));
    const link = screen.getByRole('link', { name: 'Policies/Policy templates' });
    expect(link.getAttribute('href')).toBe('/browse?category=Policies%2FPolicy%20templates');
  });

  it('exposes the mobile menu toggle to assistive tech', () => {
    render(<Navbar />);
    expect(screen.getByLabelText('Toggle menu')).toBeInTheDocument();
  });

  it('mobile menu also has no buyer auth links', async () => {
    const user = userEvent.setup();
    const { container } = render(<Navbar />);
    await user.click(screen.getByLabelText('Toggle menu'));
    expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
    expect(screen.queryByText('Get Started')).not.toBeInTheDocument();
    for (const href of hrefs(container)) expect(DEAD_ROUTES).not.toContain(href);
  });
});

describe('Footer', () => {
  it('links to no removed buyer route', () => {
    const { container } = render(<Footer />);
    for (const href of hrefs(container)) {
      expect(DEAD_ROUTES).not.toContain(href);
    }
  });

  it('advertises no seller signup — this is a single-merchant store', () => {
    render(<Footer />);
    expect(screen.queryByText('Sell a Document')).not.toBeInTheDocument();
    expect(screen.queryByText('Seller Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Create Account')).not.toBeInTheDocument();
  });

  it('keeps a staff route into the admin panel', () => {
    render(<Footer />);
    expect(screen.getByRole('link', { name: 'Staff Sign In' })).toHaveAttribute(
      'href',
      '/admin/login'
    );
  });

  it('tells buyers no account is needed', () => {
    render(<Footer />);
    expect(screen.getByText('No account needed')).toBeInTheDocument();
  });
});

describe('DocumentCard', () => {
  const doc: HRDocument = {
    id: 'acd622fd-7757-42f8-8698-d60c4cf9cfce',
    title: 'Employee Handbook',
    description: 'Desc',
    category: 'Handbook',
    type: 'single',
    price: 29.9,
    file_url: null,
    preview_url: null,
    seller_id: 'u1',
    seller_name: 'StartupHR Africa',
    downloads: 1234,
    created_at: '2026-01-01T00:00:00.000Z',
  };

  it('links to the document detail page by id', () => {
    const { container } = render(<DocumentCard doc={doc} />);
    expect(hrefs(container)).toEqual(['/documents/acd622fd-7757-42f8-8698-d60c4cf9cfce']);
  });

  it('always renders price to two decimal places', () => {
    render(<DocumentCard doc={doc} />);
    expect(screen.getByText('$29.90')).toBeInTheDocument();
  });

  it('thousands-separates the download count', () => {
    render(<DocumentCard doc={doc} />);
    expect(screen.getByText('1,234')).toBeInTheDocument();
  });

  it('falls back to a neutral badge colour for an unknown category', () => {
    // category is plain text in Postgres — a legacy or hand-edited row can
    // hold a value outside the CATEGORIES union.
    const odd = { ...doc, category: 'Mystery' as HRDocument['category'] };
    render(<DocumentCard doc={odd} />);
    const badge = screen.getByText('Mystery');
    expect(badge.className).toContain('bg-gray-100');
    expect(badge.className).not.toContain('undefined');
  });

  it('renders a zero price without crashing', () => {
    render(<DocumentCard doc={{ ...doc, price: 0, downloads: 0 }} />);
    expect(screen.getByText('$0.00')).toBeInTheDocument();
  });
});
