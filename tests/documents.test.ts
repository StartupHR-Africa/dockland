import { describe, it, expect, vi, beforeEach } from 'vitest';

const whereResult = vi.fn();

vi.mock('@/lib/db', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => whereResult(),
        orderBy: () => whereResult(),
      }),
    }),
  },
}));

const { toHRDocument, getDocumentById } = await import('@/lib/documents');

const DOC_ID = 'acd622fd-7757-42f8-8698-d60c4cf9cfce';

const row = {
  id: DOC_ID,
  title: 'Handbook',
  description: 'Desc',
  category: 'Handbook',
  type: 'single',
  price: '29.99',
  fileUrl: 'k.pdf',
  fileName: 'Handbook.pdf',
  previewUrl: null,
  uploadedBy: 'user-1',
  downloads: 12,
  createdAt: new Date('2026-01-01T00:00:00Z'),
};

beforeEach(() => vi.clearAllMocks());

describe('toHRDocument', () => {
  it('converts the numeric price column from string to number', () => {
    const doc = toHRDocument(row);
    expect(doc.price).toBe(29.99);
    expect(typeof doc.price).toBe('number');
  });

  it('always attributes documents to StartupHR Africa (single merchant)', () => {
    expect(toHRDocument(row).seller_name).toBe('StartupHR Africa');
  });

  it('tolerates a null createdAt without producing "Invalid Date"', () => {
    const doc = toHRDocument({ ...row, createdAt: null });
    expect(() => new Date(doc.created_at).toISOString()).not.toThrow();
    expect(doc.created_at).not.toContain('Invalid');
  });

  it('tolerates a null uploadedBy', () => {
    expect(toHRDocument({ ...row, uploadedBy: null }).seller_id).toBe('');
  });

  it('sorts correctly by the derived created_at (newest first)', () => {
    const older = toHRDocument({ ...row, createdAt: new Date('2025-01-01') });
    const newer = toHRDocument({ ...row, createdAt: new Date('2026-06-01') });
    expect(new Date(newer.created_at).getTime()).toBeGreaterThan(
      new Date(older.created_at).getTime()
    );
  });
});

describe('getDocumentById', () => {
  it('returns null for a non-uuid id without querying the database', async () => {
    expect(await getDocumentById('1')).toBeNull();
    expect(whereResult).not.toHaveBeenCalled();
  });

  it('returns null when the id is a valid uuid but no row exists', async () => {
    whereResult.mockResolvedValue([]);
    expect(await getDocumentById('00000000-0000-4000-8000-000000000000')).toBeNull();
  });

  it('maps a found row to the display shape', async () => {
    whereResult.mockResolvedValue([row]);
    const doc = await getDocumentById(DOC_ID);
    expect(doc).toMatchObject({ id: DOC_ID, title: 'Handbook', price: 29.99 });
  });
});
