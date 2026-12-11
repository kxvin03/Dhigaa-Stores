import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyWebhookSignature } from '@/lib/razorpay';
import { markRazorpayOrderPaid } from '@/lib/payments';

export const dynamic = 'force-dynamic';

/**
 * Razorpay webhook (Dashboard → Settings → Webhooks):
 *   URL:    https://<your-domain>/api/webhooks/razorpay
 *   Secret: the same value as RAZORPAY_WEBHOOK_SECRET
 *   Events: payment.captured, order.paid, payment.failed
 *
 * Confirms payment even when the shopper closes the tab before the checkout
 * page reports back. Safe to receive the same event more than once.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get('x-razorpay-signature'))) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  let event: any;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  try {
    const payment = event?.payload?.payment?.entity;
    const razorpayOrderId: string | undefined = payment?.order_id ?? event?.payload?.order?.entity?.id;

    if ((event.event === 'payment.captured' || event.event === 'order.paid') && razorpayOrderId && payment?.id) {
      // The amount Razorpay captured must match what we charged for the order.
      const record = await prisma.payment.findUnique({
        where: { razorpayOrderId },
        select: { amount: true },
      });
      if (record && Math.round(record.amount * 100) !== Number(payment.amount)) {
        console.error('Razorpay webhook: amount mismatch', { razorpayOrderId, expected: record.amount, got: payment.amount });
        return NextResponse.json({ received: true, ignored: 'amount mismatch' });
      }
      await markRazorpayOrderPaid({
        razorpayOrderId,
        razorpayPaymentId: payment.id,
        method: typeof payment.method === 'string' ? payment.method : null,
      });
    } else if (event.event === 'payment.failed' && razorpayOrderId) {
      // Only record the failure; the shopper may still retry and succeed.
      await prisma.payment.updateMany({
        where: { razorpayOrderId, status: { not: 'CAPTURED' } },
        data: { status: 'FAILED' },
      });
    }

    // Unknown orders and other events are acknowledged so Razorpay stops retrying.
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Razorpay webhook error:', error);
    // 500 makes Razorpay retry later.
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
