import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const selectResult = vi.fn();
const sessionsCreate = vi.fn();

vi.mock('@/lib/db', () => ({
  db: {
    select: () => ({ from: () => ({ where: () => selectResult() }) }),
  },
}));

vi.mock('@/lib/stripe', () => ({
  getStripe: () => ({ checkout: { sessions: { create: sessionsCreate } } }),
}));

const { POST } = await import('@/app/api/checkout/route');

const DOC_ID = 'acd622fd-7757-42f8-8698-d60c4cf9cfce';

function post(body: unknown, raw = false) {
  return new NextRequest('http://localhost:3000/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: raw ? (body as string) : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionsCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/pay/cs_test_123' });
});

describe('POST /api/checkout', () => {
  it('creates a session priced from the database, ignoring any client price', async () => {
    selectResult.mockResolvedValue([
      { id: DOC_ID, title: 'Handbook', price: '29.99', fileUrl: `${DOC_ID}.pdf` },
    ]);

    // A malicious client tries to buy a $29.99 document for one cent.
    const res = await POST(post({ documentId: DOC_ID, price: 0.01, title: 'Free stuff' }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: 'https://checkout.stripe.com/pay/cs_test_123' });

    const arg = sessionsCreate.mock.calls[0][0];
    expect(arg.line_items[0].price_data.unit_amount).toBe(2999);
    expect(arg.line_items[0].price_data.product_data.name).toBe('Handbook');
    expect(arg.metadata).toEqual({ documentId: DOC_ID });
  });

  it('converts price to integer cents without floating-point drift', async () => {
    selectResult.mockResolvedValue([
      { id: DOC_ID, title: 'Doc', price: '19.99', fileUrl: `${DOC_ID}.pdf` },
    ]);
    await POST(post({ documentId: DOC_ID }));
    const unitAmount = sessionsCreate.mock.calls[0][0].line_items[0].price_data.unit_amount;
    expect(Number.isInteger(unitAmount)).toBe(true);
    expect(unitAmount).toBe(1999);
  });

  it('404s an unknown document', async () => {
    selectResult.mockResolvedValue([]);
    const res = await POST(post({ documentId: '00000000-0000-4000-8000-000000000000' }));
    expect(res.status).toBe(404);
    expect(sessionsCreate).not.toHaveBeenCalled();
  });

  it('409s a document with no file attached, rather than taking money for nothing', async () => {
    selectResult.mockResolvedValue([{ id: DOC_ID, title: 'Doc', price: '10', fileUrl: null }]);
    const res = await POST(post({ documentId: DOC_ID }));
    expect(res.status).toBe(409);
    expect(sessionsCreate).not.toHaveBeenCalled();
  });

  it.each([
    ['a legacy mock id', '1'],
    ['a non-uuid string', 'not-a-uuid'],
    ['an empty id', ''],
    ['a sql injection attempt', `' OR 1=1 --`],
  ])('400s %s without touching the database', async (_label, documentId) => {
    const res = await POST(post({ documentId }));
    expect(res.status).toBe(400);
    expect(selectResult).not.toHaveBeenCalled();
  });

  it('400s a missing documentId', async () => {
    const res = await POST(post({}));
    expect(res.status).toBe(400);
  });

  it('400s a non-string documentId instead of throwing', async () => {
    const res = await POST(post({ documentId: { evil: true } }));
    expect(res.status).toBe(400);
  });

  it('400s a malformed JSON body instead of returning a 500', async () => {
    const res = await POST(post('{ not json', true));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid JSON body' });
  });
});
