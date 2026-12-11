import { prisma } from './prisma';

/**
 * Marks a Razorpay order as paid. Safe to call more than once (the browser
 * callback and the webhook can both arrive): an already-paid order is left as
 * is, and the order status only moves forward from PLACED.
 *
 * Returns false when no order is linked to `razorpayOrderId`.
 */
export async function markRazorpayOrderPaid(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string | null;
  method?: string | null;
}): Promise<{ orderId: string } | null> {
  const payment = await prisma.payment.findUnique({
    where: { razorpayOrderId: params.razorpayOrderId },
    select: { orderId: true },
  });
  if (!payment) return null;

  await prisma.$transaction([
    prisma.payment.update({
      where: { razorpayOrderId: params.razorpayOrderId },
      data: {
        razorpayPaymentId: params.razorpayPaymentId,
        ...(params.razorpaySignature ? { razorpaySignature: params.razorpaySignature } : {}),
        ...(params.method ? { method: params.method } : {}),
        status: 'CAPTURED',
      },
    }),
    prisma.order.updateMany({
      where: { id: payment.orderId, paymentStatus: { not: 'PAID' } },
      data: { paymentStatus: 'PAID' },
    }),
    prisma.order.updateMany({
      where: { id: payment.orderId, status: 'PLACED' },
      data: { status: 'CONFIRMED' },
    }),
  ]);

  return { orderId: payment.orderId };
}
