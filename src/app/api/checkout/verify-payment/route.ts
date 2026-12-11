import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SIMULATED_PREFIX, testPaymentsAllowed, verifyRazorpaySignature } from '@/lib/razorpay';
import { markRazorpayOrderPaid } from '@/lib/payments';
import { rateLimit } from '@/lib/rateLimit';

/**
 * Called by the checkout page after Razorpay's popup succeeds. The order is only
 * marked paid when the Razorpay signature checks out AND the Razorpay order is
 * the one created for this order at checkout. The Razorpay webhook
 * (/api/webhooks/razorpay) does the same if the shopper closes the tab first.
 */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, 'verify-payment', { limit: 20, windowSec: 600 });
  if (limited) return limited;

  try {
    const body = await req.json().catch(() => ({}));
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body ?? {};

    if (
      typeof orderId !== 'string' ||
      typeof razorpayOrderId !== 'string' ||
      typeof razorpayPaymentId !== 'string' ||
      !orderId ||
      !razorpayOrderId ||
      !razorpayPaymentId
    ) {
      return NextResponse.json({ error: 'Missing payment identifiers' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, paymentMethod: true, paymentStatus: true, payment: { select: { razorpayOrderId: true } } },
    });

    // The Razorpay order must be the one we created for this order at checkout.
    if (!order || order.paymentMethod !== 'RAZORPAY' || order.payment?.razorpayOrderId !== razorpayOrderId) {
      return NextResponse.json({ error: 'Invalid payment details' }, { status: 400 });
    }

    if (order.paymentStatus === 'PAID') {
      return NextResponse.json({ success: true, message: 'Payment already confirmed' });
    }

    const isSimulated = razorpayOrderId.startsWith(SIMULATED_PREFIX);
    const isValid = isSimulated
      ? testPaymentsAllowed()
      : verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    await markRazorpayOrderPaid({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: typeof razorpaySignature === 'string' ? razorpaySignature : null,
    });

    return NextResponse.json({ success: true, message: 'Payment successfully verified' });
  } catch (error) {
    console.error('Payment verification error:', error);
    return NextResponse.json(
      { error: 'We could not confirm your payment. If money was deducted, please contact us with your order number.' },
      { status: 500 }
    );
  }
}
