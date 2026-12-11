import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

/** All orders, newest first, with their line items and payment record. */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const orders = await prisma.order.findMany({
      include: { orderItems: true, payment: true },
      orderBy: { createdAt: 'desc' },
      // Most recent 500 keeps the admin list fast as order volume grows.
      take: 500,
    });
    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Error trying to load orders:', error);
    return NextResponse.json({ error: 'Could not load orders. Please try again.' }, { status: 500 });
  }
}
