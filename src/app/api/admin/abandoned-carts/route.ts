import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { inputErrorResponse } from '@/lib/formInput';

export const dynamic = 'force-dynamic';

const IDLE_MS = 60 * 60 * 1000; // a bag counts as abandoned after 1 hour without changes

/**
 * Signed-in customers' saved bags with items that haven't changed for 1+ hour
 * and that weren't followed by an order. Totals use current product prices
 * (plus variant price changes), excluding stitching add-ons.
 */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const cutoff = new Date(Date.now() - IDLE_MS);
    const carts = await prisma.cart.findMany({
      where: {
        userId: { not: null },
        updatedAt: { lt: cutoff },
        // has items, and none of them were touched in the last hour
        items: { some: {}, none: { updatedAt: { gte: cutoff } } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 200,
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
            addresses: { select: { phone: true, isDefault: true }, orderBy: { isDefault: 'desc' }, take: 1 },
            orders: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
        items: {
          orderBy: { createdAt: 'asc' },
          include: {
            product: { select: { name: true, price: true, slug: true } },
            variant: { select: { size: true, color: true, priceDelta: true } },
          },
        },
      },
    });

    const result = [];
    for (let i = 0; i < carts.length; i++) {
      const cart = carts[i];
      const user = cart.user;
      if (!user) continue;

      let lastActivity = cart.updatedAt.getTime();
      for (let j = 0; j < cart.items.length; j++) {
        lastActivity = Math.max(lastActivity, cart.items[j].updatedAt.getTime());
      }
      // Skip bags the customer went on to check out (checkout doesn't clear the saved bag).
      const lastOrder = user.orders[0];
      if (lastOrder && lastOrder.createdAt.getTime() >= lastActivity) continue;

      let total = 0;
      let quantity = 0;
      const items = cart.items.map((item) => {
        const unitPrice = item.product.price + (item.variant?.priceDelta ?? 0);
        total += unitPrice * item.quantity;
        quantity += item.quantity;
        const option = [item.variant?.size, item.variant?.color].filter(Boolean).join(' / ');
        return {
          name: item.product.name,
          option: option || null,
          quantity: item.quantity,
          unitPrice,
        };
      });

      result.push({
        id: cart.id,
        customerName: user.name,
        email: user.email,
        phone: user.phone || user.addresses[0]?.phone || null,
        items,
        quantity,
        total: Math.round(total),
        lastActivity: new Date(lastActivity).toISOString(),
      });
    }

    return NextResponse.json({ carts: result });
  } catch (error) {
    return inputErrorResponse(error, 'load abandoned bags');
  }
}
