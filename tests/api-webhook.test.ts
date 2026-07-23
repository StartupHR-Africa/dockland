import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const constructEvent = vi.fn();
const recordPurchase = vi.fn();

vi.mock('@/lib/stripe', () => ({
  getStripe: () => ({ webhooks: { constructEvent } }),
}));

vi.mock('@/lib/purchases', () => ({ recordPurchase }));

const { POST } = await import('@/app/api/webhook/route');

const DOC_ID = 'acd622fd-7757-42f8-8698-d60c4cf9cfce';

function req(body = '{}', sig: string | null = 'sig_ok') {
  return new NextRequest('http://localhost:3000/api/webhook', {
    method: 'POST',
    headers: sig ? { 'stripe-signature': sig } : {},
    body,
  });
}

const completedEvent = {
  type: 'checkout.session.completed',
  data: {
    object: {
      id: 'cs_test_123',
      payment_status: 'paid',
      amount_total: 2999,
      metadata: { documentId: DOC_ID },
      customer_details: { email: 'buyer@example.com' },
    },
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  recordPurchase.mockResolvedValue({ status: 'recorded', documentId: DOC_ID });
});

describe('POST /api/webhook', () => {
  it('rejects a request with no signature header', async () => {
    const res = await POST(req('{}', null));
    expect(res.status).toBe(400);
    expect(constructEvent).not.toHaveBeenCalled();
  });

  it('rejects a forged signature and records nothing', async () => {
    constructEvent.mockImplementation(() => {
      throw new Error('bad signature');
    });
    const res = await POST(req());
    expect(res.status).toBe(400);
    expect(recordPurchase).not.toHaveBeenCalled();
  });

  it('verifies the signature against the configured webhook secret', async () => {
    constructEvent.mockReturnValue(completedEvent);
    await POST(req('raw-body'));
    expect(constructEvent).toHaveBeenCalledWith('raw-body', 'sig_ok', process.env.STRIPE_WEBHOOK_SECRET);
  });

  it('hands a completed checkout to recordPurchase and acknowledges', async () => {
    constructEvent.mockReturnValue(completedEvent);
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true });
    expect(recordPurchase).toHaveBeenCalledWith(completedEvent.data.object);
  });

  it('acknowledges a duplicate delivery (Stripe retry) with 200', async () => {
    constructEvent.mockReturnValue(completedEvent);
    recordPurchase.mockResolvedValue({ status: 'duplicate', documentId: DOC_ID });
    const res = await POST(req());
    expect(res.status).toBe(200);
  });

  it.each([['unpaid'], ['malformed'], ['unknown-document']])(
    'acknowledges an ignored event (%s) with 200 so Stripe stops retrying',
    async (reason) => {
      constructEvent.mockReturnValue(completedEvent);
      recordPurchase.mockResolvedValue({ status: 'ignored', reason });
      const res = await POST(req());
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ received: true });
    }
  );

  it('ignores event types it does not handle', async () => {
    constructEvent.mockReturnValue({ type: 'payment_intent.created', data: { object: {} } });
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(recordPurchase).not.toHaveBeenCalled();
  });
});
