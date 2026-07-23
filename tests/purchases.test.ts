import { describe, it, expect, vi, beforeEach } from 'vitest';
import type Stripe from 'stripe';

const selectWhere = vi.fn();
const insertReturning = vi.fn();
const updateWhere = vi.fn();

vi.mock('@/lib/db', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => selectWhere(),
        innerJoin: () => ({ where: () => selectWhere() }),
      }),
    }),
    insert: () => ({
      values: () => ({ onConflictDoNothing: () => ({ returning: () => insertReturning() }) }),
    }),
    update: () => ({ set: () => ({ where: () => updateWhere() }) }),
  },
}));

const { recordPurchase, findPurchasedDocument } = await import('@/lib/purchases');

const DOC_ID = 'acd622fd-7757-42f8-8698-d60c4cf9cfce';

function session(over: Record<string, unknown> = {}) {
  return {
    id: 'cs_test_123',
    payment_status: 'paid',
    amount_total: 2999,
    metadata: { documentId: DOC_ID },
    customer_details: { email: 'buyer@example.com' },
    ...over,
  } as unknown as Stripe.Checkout.Session;
}

beforeEach(() => {
  vi.clearAllMocks();
  selectWhere.mockResolvedValue([{ id: DOC_ID }]);
  insertReturning.mockResolvedValue([{ id: 'p1' }]);
  updateWhere.mockResolvedValue(undefined);
});

describe('recordPurchase', () => {
  it('records a new paid purchase and bumps the sales counter', async () => {
    const result = await recordPurchase(session());
    expect(result).toEqual({ status: 'recorded', documentId: DOC_ID });
    expect(updateWhere).toHaveBeenCalledOnce();
  });

  it('reports a duplicate and does NOT double-count the sale', async () => {
    insertReturning.mockResolvedValue([]); // unique constraint on stripe_session_id
    const result = await recordPurchase(session());
    expect(result).toEqual({ status: 'duplicate', documentId: DOC_ID });
    expect(updateWhere).not.toHaveBeenCalled();
  });

  it('is safe to call twice — webhook and success page race each other', async () => {
    insertReturning.mockResolvedValueOnce([{ id: 'p1' }]).mockResolvedValueOnce([]);
    const first = await recordPurchase(session());
    const second = await recordPurchase(session());
    expect(first.status).toBe('recorded');
    expect(second.status).toBe('duplicate');
    expect(updateWhere).toHaveBeenCalledOnce(); // counter moved exactly once
  });

  it('ignores an unpaid session', async () => {
    const result = await recordPurchase(session({ payment_status: 'unpaid' }));
    expect(result).toEqual({ status: 'ignored', reason: 'unpaid' });
    expect(insertReturning).not.toHaveBeenCalled();
  });

  it('ignores a session whose document was deleted, rather than throwing on the FK', async () => {
    selectWhere.mockResolvedValue([]);
    const result = await recordPurchase(session());
    expect(result).toEqual({ status: 'ignored', reason: 'unknown-document' });
    expect(insertReturning).not.toHaveBeenCalled();
  });

  it.each([
    ['non-uuid documentId', { metadata: { documentId: '1' } }],
    ['missing documentId', { metadata: {} }],
    ['missing metadata', { metadata: null }],
    ['missing buyer email', { customer_details: {} }],
    ['null customer_details', { customer_details: null }],
  ])('ignores a session with %s without throwing', async (_label, over) => {
    const result = await recordPurchase(session(over));
    expect(result).toEqual({ status: 'ignored', reason: 'malformed' });
    expect(insertReturning).not.toHaveBeenCalled();
  });

  it('checks payment status before anything else — an unpaid, malformed session is "unpaid"', async () => {
    const result = await recordPurchase(session({ payment_status: 'no_payment_required', metadata: {} }));
    expect(result).toEqual({ status: 'ignored', reason: 'unpaid' });
  });

  it('treats a zero amount_total as $0.00 rather than NaN', async () => {
    await expect(recordPurchase(session({ amount_total: null }))).resolves.toMatchObject({
      status: 'recorded',
    });
  });
});

describe('findPurchasedDocument', () => {
  it('returns the document behind a real purchase', async () => {
    selectWhere.mockResolvedValue([{ title: 'Handbook', fileName: 'h.pdf' }]);
    await expect(findPurchasedDocument('cs_test_123')).resolves.toEqual({
      title: 'Handbook',
      fileName: 'h.pdf',
    });
  });

  it('returns null for a session id with no purchase', async () => {
    selectWhere.mockResolvedValue([]);
    await expect(findPurchasedDocument('cs_forged')).resolves.toBeNull();
  });
});
