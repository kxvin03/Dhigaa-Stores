import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { AWAITING_DISPATCH_STATUSES, countsAsRevenue, parseShippingAddress } from '@/lib/orders';

export const dynamic = 'force-dynamic';

const LOW_STOCK_THRESHOLD = 5;

const IST_OFFSET_MS = 330 * 60 * 1000; // the store is in Erode; day/month boundaries use IST
const DAY_MS = 24 * 60 * 60 * 1000;

function istStartOfDay(now: Date): Date {
  const shifted = new Date(now.getTime() + IST_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - IST_OFFSET_MS);
}

function istStartOfMonth(now: Date): Date {
  const shifted = new Date(now.getTime() + IST_OFFSET_MS);
  shifted.setUTCDate(1);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - IST_OFFSET_MS);
}

/**
 * Live store metrics. Sales follow the revenue rule in `countsAsRevenue` (src/lib/orders.ts):
 * not cancelled/returned, and either PAID or a pay-later (COD / store pickup) order that
 * hasn't failed or been refunded. "Week" is the last 7 days including today.
 */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const now = new Date();
    const todayStart = istStartOfDay(now);
    const yesterdayStart = new Date(todayStart.getTime() - DAY_MS);
    const weekStart = new Date(todayStart.getTime() - 6 * DAY_MS);
    const monthStart = istStartOfMonth(now);
    const since = new Date(Math.min(yesterdayStart.getTime(), weekStart.getTime(), monthStart.getTime()));

    const [
      periodOrders,
      ordersCount,
      pendingFulfillment,
      activeTailoring,
      patronsCount,
      lowStockCount,
      lowStock,
      recent,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: since } },
        select: { createdAt: true, totalAmount: true, status: true, paymentStatus: true, paymentMethod: true },
      }),
      prisma.order.count(),
      prisma.order.count({ where: { status: { in: AWAITING_DISPATCH_STATUSES } } }),
      prisma.order.count({ where: { status: 'STITCHING' } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count({ where: { stock: { lte: LOW_STOCK_THRESHOLD } } }),
      prisma.product.findMany({
        where: { stock: { lte: LOW_STOCK_THRESHOLD } },
        orderBy: [{ stock: 'asc' }, { name: 'asc' }],
        take: 6,
        select: { id: true, name: true, sku: true, stock: true, price: true, isPublished: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: { orderItems: { select: { productName: true }, take: 1 }, _count: { select: { orderItems: true } } },
      }),
    ]);

    let salesToday = 0;
    let salesYesterday = 0;
    let salesWeek = 0;
    let salesMonth = 0;
    let ordersMonth = 0;
    for (let i = 0; i < periodOrders.length; i++) {
      const o = periodOrders[i];
      if (!countsAsRevenue(o)) continue;
      const t = o.createdAt.getTime();
      if (t >= todayStart.getTime()) salesToday += o.totalAmount;
      else if (t >= yesterdayStart.getTime()) salesYesterday += o.totalAmount;
      if (t >= weekStart.getTime()) salesWeek += o.totalAmount;
      if (t >= monthStart.getTime()) {
        salesMonth += o.totalAmount;
        ordersMonth += 1;
      }
    }

    const recentOrders = recent.map((o) => {
      const address = parseShippingAddress(o.shippingAddressJson);
      const extra = o._count.orderItems - 1;
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        customer: o.customerName,
        city: address.city || '',
        deliveryType: o.deliveryType,
        amount: o.totalAmount,
        status: o.status,
        createdAt: o.createdAt,
        item: (o.orderItems[0]?.productName || 'Order') + (extra > 0 ? ` + ${extra} more` : ''),
      };
    });

    return NextResponse.json({
      metrics: {
        salesToday,
        salesYesterday,
        salesWeek,
        salesMonth,
        ordersMonth,
        ordersCount,
        pendingFulfillment,
        activeTailoring,
        lowStockCount,
        patronsCount,
        lowStockThreshold: LOW_STOCK_THRESHOLD,
      },
      recentOrders,
      lowStockItems: lowStock,
    });
  } catch (error) {
    console.error('Error trying to load dashboard metrics:', error);
    return NextResponse.json({ error: 'Could not load the dashboard. Please try again.' }, { status: 500 });
  }
}
