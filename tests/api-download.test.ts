import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const purchaseJoinResult = vi.fn();
const documentResult = vi.fn();
const getStaffSession = vi.fn();
const readDocumentFile = vi.fn();

// db.select().from(purchases).innerJoin(...).where(...)  → buyer path
// db.select().from(documents).where(...)                 → staff path
vi.mock('@/lib/db', () => ({
  db: {
    select: () => ({
      from: () => ({
        innerJoin: () => ({ where: () => purchaseJoinResult() }),
        where: () => documentResult(),
      }),
    }),
  },
}));

vi.mock('@/lib/admin', () => ({ getStaffSession }));

vi.mock('@/lib/storage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/storage')>();
  return { ...actual, readDocumentFile };
});

const { GET } = await import('@/app/api/download/route');

const DOC_ID = 'acd622fd-7757-42f8-8698-d60c4cf9cfce';

function get(query: string) {
  return new NextRequest(`http://localhost:3000/api/download${query}`);
}

beforeEach(() => {
  vi.clearAllMocks();
  readDocumentFile.mockResolvedValue(Buffer.from('%PDF-1.4 fake'));
});

describe('GET /api/download — buyer path', () => {
  it('streams the file for a session id backed by a real purchase', async () => {
    purchaseJoinResult.mockResolvedValue([
      { fileUrl: `${DOC_ID}.pdf`, fileName: 'Handbook.pdf', title: 'Handbook' },
    ]);

    const res = await GET(get('?session_id=cs_test_real'));

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(res.headers.get('Content-Disposition')).toBe('attachment; filename="Handbook.pdf"');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toContain('%PDF');
  });

  it('403s a forged session id that matches no purchase', async () => {
    purchaseJoinResult.mockResolvedValue([]);
    const res = await GET(get('?session_id=cs_test_forged'));
    expect(res.status).toBe(403);
    expect(readDocumentFile).not.toHaveBeenCalled();
  });

  it('does not require a staff session for the buyer path', async () => {
    purchaseJoinResult.mockResolvedValue([
      { fileUrl: `${DOC_ID}.pdf`, fileName: 'a.pdf', title: 'A' },
    ]);
    const res = await GET(get('?session_id=cs_test_real'));
    expect(res.status).toBe(200);
    expect(getStaffSession).not.toHaveBeenCalled();
  });

  it('sanitises a malicious stored filename in the Content-Disposition header', async () => {
    purchaseJoinResult.mockResolvedValue([
      { fileUrl: `${DOC_ID}.pdf`, fileName: 'evil.pdf"\r\nX-Injected: yes', title: 'Evil' },
    ]);
    const res = await GET(get('?session_id=cs_test_real'));
    const disposition = res.headers.get('Content-Disposition')!;
    expect(disposition).not.toContain('\r');
    expect(disposition).not.toContain('\n');
    expect(res.headers.get('X-Injected')).toBeNull();
  });

  it('404s when the database row has no file attached', async () => {
    purchaseJoinResult.mockResolvedValue([{ fileUrl: null, fileName: null, title: 'A' }]);
    const res = await GET(get('?session_id=cs_test_real'));
    expect(res.status).toBe(404);
  });

  it('404s when the file is missing from disk', async () => {
    purchaseJoinResult.mockResolvedValue([
      { fileUrl: `${DOC_ID}.pdf`, fileName: 'a.pdf', title: 'A' },
    ]);
    readDocumentFile.mockRejectedValue(new Error('ENOENT'));
    const res = await GET(get('?session_id=cs_test_real'));
    expect(res.status).toBe(404);
  });
});

describe('GET /api/download — staff preview path', () => {
  it('401s an anonymous caller', async () => {
    getStaffSession.mockResolvedValue(null);
    const res = await GET(get(`?document_id=${DOC_ID}`));
    expect(res.status).toBe(401);
    expect(readDocumentFile).not.toHaveBeenCalled();
  });

  it('checks auth before validating the id, so ids cannot be probed anonymously', async () => {
    getStaffSession.mockResolvedValue(null);
    const res = await GET(get('?document_id=not-a-uuid'));
    // 401, not 400 — an anonymous caller learns nothing about id validity
    expect(res.status).toBe(401);
    expect(documentResult).not.toHaveBeenCalled();
  });

  it('serves the file to a signed-in staff member', async () => {
    getStaffSession.mockResolvedValue({ user: { id: 'u1', role: 'admin' } });
    documentResult.mockResolvedValue([
      { fileUrl: `${DOC_ID}.pdf`, fileName: 'a.pdf', title: 'A' },
    ]);
    const res = await GET(get(`?document_id=${DOC_ID}`));
    expect(res.status).toBe(200);
  });

  it('400s a non-uuid document id for staff instead of a database 500', async () => {
    getStaffSession.mockResolvedValue({ user: { id: 'u1', role: 'admin' } });
    const res = await GET(get('?document_id=1'));
    expect(res.status).toBe(400);
    expect(documentResult).not.toHaveBeenCalled();
  });

  it('404s a staff request for a document that does not exist', async () => {
    getStaffSession.mockResolvedValue({ user: { id: 'u1', role: 'admin' } });
    documentResult.mockResolvedValue([]);
    const res = await GET(get(`?document_id=${DOC_ID}`));
    expect(res.status).toBe(404);
  });
});

describe('GET /api/download — no parameters', () => {
  it('400s when neither session_id nor document_id is given', async () => {
    const res = await GET(get(''));
    expect(res.status).toBe(400);
  });
});
