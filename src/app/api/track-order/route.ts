import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseAddOns, parseShippingAddress } from '@/lib/orders';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

// Checkout stores this placeholder when a guest leaves email blank; it must never unlock an order.
const PLACEHOLDER_EMAIL = 'guest@dhigaafashions.com';

const NOT_FOUND =
  "We couldn't find an order with that order number and phone/email. Please check both and try again.";

function lastTenDigits(value: string): string {
  return value.replace(/[^0-9]/g, '').slice(-10);
}

/**
 * Public order lookup. Requires the order number AND the phone or email used at checkout,
 * so details can't be read by guessing order numbers. Returns only what a customer needs
 * to follow their delivery (no full address, phone or email).
 */
export async function POST(req: NextRequest) {
  try {
    // Brute-force guard: 10 lookups per 10 minutes per IP.
    const limited = await rateLimit(req, 'track-order', {
      limit: 10,
      windowSec: 600,
      message: 'Too many lookups. Please wait a few minutes and try again.',
    });
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    const orderNumber = String(body?.orderNumber || '').trim().toUpperCase();
    const contact = String(body?.contact || '').trim();

    if (!orderNumber || !contact) {
      return NextResponse.json(
        { error: 'Enter your order number and the phone number or email used at checkout' },
        { status: 400 }
      );
    }

    const isEmail = contact.includes('@');
    if (!isEmail && lastTenDigits(contact).length < 10) {
      return NextResponse.json(
        { error: 'Enter the full 10-digit phone number or the email used at checkout' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { orderItems: true },
    });

    let matches = false;
    if (order) {
      if (isEmail) {
        const email = order.customerEmail.trim().toLowerCase();
        matches = email !== PLACEHOLDER_EMAIL && email === contact.toLowerCase();
      } else {
        const stored = lastTenDigits(order.customerPhone);
        matches = stored.length === 10 && stored === lastTenDigits(contact);
      }
    }

    if (!order || !matches) {
      return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
    }

    const address = parseShippingAddress(order.shippingAddressJson);
    return NextResponse.json({
      order: {
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        customerFirstName: order.customerName.trim().split(/\s+/)[0] || '',
        city: address.city || '',
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        deliveryType: order.deliveryType,
        trackingNumber: order.trackingNumber,
        courierPartner: order.courierPartner,
        estimatedDelivery: order.estimatedDelivery,
        totalAmount: order.totalAmount,
        items: order.orderItems.map((item) => ({
          productName: item.productName,
          variantTitle: item.variantTitle,
          quantity: item.quantity,
          price: item.price,
          imageUrl: item.imageUrl,
          addOns: parseAddOns(item.addOnsJson).map((a) => a.name),
        })),
      },
    });
  } catch (error) {
    console.error('Order tracking error:', error);
    return NextResponse.json({ error: 'Could not look up the order. Please try again.' }, { status: 500 });
  }
}
