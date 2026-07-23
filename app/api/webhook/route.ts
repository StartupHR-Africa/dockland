import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { recordPurchase } from '@/lib/purchases';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    // Anything unpaid, malformed, or pointing at a deleted document is
    // acknowledged rather than 500'd — a 500 makes Stripe retry forever.
    await recordPurchase(event.data.object as Stripe.Checkout.Session);
  }

  return NextResponse.json({ received: true });
}
