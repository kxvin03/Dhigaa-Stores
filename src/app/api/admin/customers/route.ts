import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { countsAsRevenue, parseShippingAddress } from '@/lib/orders';

export const dynamic = 'force-dynamic';

/**
 * Registered customers with their order totals. Orders are linked by userId (orders a
 * customer placed while signed in). "totalSpent" uses the same revenue rule as the dashboard.
 */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const users = await prisma.user.findMany({
      where: { role: 'CUSTOMER' },
      orderBy: { createdAt: 'desc' },
      // Most recent 500 keeps the admin list fast as the customer base grows.
      take: 500,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        loyaltyTier: true,
        loyaltyPoints: true,
        birthDate: true,
        anniversaryDate: true,
        createdAt: true,
        addresses: {
          select: { city: true, state: true, isDefault: true, phone: true },
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
          take: 1,
        },
        orders: {
          select: {
            totalAmount: true,
            status: true,
            paymentStatus: true,
            paymentMethod: true,
            customerPhone: true,
            shippingAddressJson: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    const customers = users.map((u) => {
      let totalSpent = 0;
      for (let i = 0; i < u.orders.length; i++) {
        if (countsAsRevenue(u.orders[i])) totalSpent += u.orders[i].totalAmount;
      }
      const latest = u.orders[0];
      const latestAddress = latest ? parseShippingAddress(latest.shippingAddressJson) : {};
      const saved = u.addresses[0];
      const city = saved
        ? [saved.city, saved.state].filter(Boolean).join(', ')
        : [latestAddress.city, latestAddress.state].filter(Boolean).join(', ');

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || saved?.phone || latest?.customerPhone || null,
        city,
        tier: u.loyaltyTier,
        points: u.loyaltyPoints,
        birthDate: u.birthDate,
        anniversaryDate: u.anniversaryDate,
        joinedAt: u.createdAt,
        ordersCount: u.orders.length,
        totalSpent,
        lastOrderAt: latest ? latest.createdAt : null,
      };
    });

    return NextResponse.json({ customers });
  } catch (error) {
    console.error('Error trying to load customers:', error);
    return NextResponse.json({ error: 'Could not load customers. Please try again.' }, { status: 500 });
  }
}
