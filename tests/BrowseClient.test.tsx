/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HRDocument } from '@/types';

const push = vi.fn();
let searchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/browse',
  useSearchParams: () => searchParams,
}));

const { default: BrowseClient } = await import('@/app/browse/BrowseClient');

function doc(over: Partial<HRDocument>): HRDocument {
  return {
    id: crypto.randomUUID(),
    title: 'Doc',
    description: 'Desc',
    category: 'Handbook',
    type: 'single',
    price: 10,
    file_url: null,
    preview_url: null,
    seller_id: 'u1',
    seller_name: 'StartupHR Africa',
    downloads: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

const DOCS: HRDocument[] = [
  doc({ title: 'Employee Handbook', category: 'Handbook', price: 50, downloads: 100, created_at: '2026-01-01T00:00:00.000Z' }),
  doc({ title: 'Onboarding Kit', category: 'Onboarding', price: 10, downloads: 500, created_at: '2026-06-01T00:00:00.000Z' }),
  doc({ title: 'Leave Policy', description: 'Covers annual leave', category: 'Benefits', price: 30, downloads: 50, created_at: '2026-03-01T00:00:00.000Z' }),
];

beforeEach(() => {
  vi.clearAllMocks();
  searchParams = new URLSearchParams();
});

/** Document card titles, in render order. The sidebar's "Categories" heading
 *  is also an h3, so scope the query to the results grid. */
function titles() {
  return within(document.querySelector('.grid.grid-cols-1')!)
    .getAllByRole('heading', { level: 3 })
    .map((h) => h.textContent);
}

describe('BrowseClient', () => {
  it('renders every document passed in from the server', () => {
    render(<BrowseClient documents={DOCS} />);
    expect(screen.getByText('3 documents found')).toBeInTheDocument();
    expect(screen.getByText('Employee Handbook')).toBeInTheDocument();
  });

  it('renders an empty catalog without crashing', () => {
    render(<BrowseClient documents={[]} />);
    expect(screen.getByText('0 documents found')).toBeInTheDocument();
    expect(screen.getByText('No documents found')).toBeInTheDocument();
  });

  it('uses the singular noun for exactly one result', () => {
    render(<BrowseClient documents={[DOCS[0]]} />);
    expect(screen.getByText('1 document found')).toBeInTheDocument();
  });

  it('filters by title as the user types', async () => {
    const user = userEvent.setup();
    render(<BrowseClient documents={DOCS} />);
    await user.type(screen.getByPlaceholderText('Search documents...'), 'onboarding');
    expect(screen.getByText('1 document found')).toBeInTheDocument();
    expect(screen.getByText('Onboarding Kit')).toBeInTheDocument();
  });

  it('search is case-insensitive and matches the description too', async () => {
    const user = userEvent.setup();
    render(<BrowseClient documents={DOCS} />);
    await user.type(screen.getByPlaceholderText('Search documents...'), 'ANNUAL LEAVE');
    expect(screen.getByText('Leave Policy')).toBeInTheDocument();
    expect(screen.getByText('1 document found')).toBeInTheDocument();
  });

  it('shows the empty state when a search matches nothing', async () => {
    const user = userEvent.setup();
    render(<BrowseClient documents={DOCS} />);
    await user.type(screen.getByPlaceholderText('Search documents...'), 'zzzz');
    expect(screen.getByText('No documents found')).toBeInTheDocument();
  });

  it('respects the ?category= param from the server-rendered URL', () => {
    searchParams = new URLSearchParams('category=Benefits');
    render(<BrowseClient documents={DOCS} />);
    expect(screen.getByText('1 document found')).toBeInTheDocument();
    expect(screen.getByText('Leave Policy')).toBeInTheDocument();
  });

  it('sorts by popularity (downloads) by default', () => {
    render(<BrowseClient documents={DOCS} />);
    expect(titles()[0]).toBe('Onboarding Kit'); // 500 downloads
  });

  it('sorts by price ascending', async () => {
    const user = userEvent.setup();
    render(<BrowseClient documents={DOCS} />);
    await user.selectOptions(screen.getByRole('combobox'), 'price_asc');
    expect(titles()).toEqual(['Onboarding Kit', 'Leave Policy', 'Employee Handbook']);
  });

  it('sorts by price descending', async () => {
    const user = userEvent.setup();
    render(<BrowseClient documents={DOCS} />);
    await user.selectOptions(screen.getByRole('combobox'), 'price_desc');
    expect(titles()).toEqual(['Employee Handbook', 'Leave Policy', 'Onboarding Kit']);
  });

  it('sorts by newest', async () => {
    const user = userEvent.setup();
    render(<BrowseClient documents={DOCS} />);
    await user.selectOptions(screen.getByRole('combobox'), 'newest');
    expect(titles()[0]).toBe('Onboarding Kit'); // 2026-06-01
  });

  it('pushes the category into the URL when a category is clicked', async () => {
    const user = userEvent.setup();
    render(<BrowseClient documents={DOCS} />);
    await user.click(screen.getAllByRole('button', { name: 'Onboarding' })[0]);
    expect(push).toHaveBeenCalledWith('/browse?category=Onboarding', { scroll: false });
  });

  it('clears the category from the URL when "All Categories" is clicked', async () => {
    searchParams = new URLSearchParams('category=Benefits');
    const user = userEvent.setup();
    render(<BrowseClient documents={DOCS} />);
    await user.click(screen.getByRole('button', { name: 'All Categories' }));
    expect(push).toHaveBeenCalledWith('/browse', { scroll: false });
  });

  it('does not mutate the documents array it was given while sorting', async () => {
    const user = userEvent.setup();
    const original = [...DOCS];
    render(<BrowseClient documents={DOCS} />);
    await user.selectOptions(screen.getByRole('combobox'), 'price_asc');
    expect(DOCS).toEqual(original);
  });
});
