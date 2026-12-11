import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type Params = { params: { id: string } };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Order confirmation details for the order-success page. Keyed ONLY by the internal order
 * UUID that checkout returns (unguessable), never by the human order number — use
 * POST /api/track-order (order number + phone/email) for lookups by order number.
 */
export async function GET(_req: NextRequest, { params }: Params) {
  if (!UUID_RE.test(params.id || '')) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        orderNumber: true,
        createdAt: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        status: true,
        paymentStatus: true,
        paymentMethod: true,
        totalAmount: true,
        subtotal: true,
        discountAmount: true,
        shippingAmount: true,
        taxGst: true,
        couponCode: true,
        shippingAddressJson: true,
        deliveryType: true,
        trackingNumber: true,
        courierPartner: true,
        estimatedDelivery: true,
        orderItems: {
          select: {
            id: true,
            productName: true,
            variantTitle: true,
            price: true,
            quantity: true,
            addOnsJson: true,
            imageUrl: true,
          },
        },
      },
    });
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (error) {
    console.error('Error trying to load order confirmation:', error);
    return NextResponse.json({ error: 'Could not load the order. Please try again.' }, { status: 500 });
  }
}
