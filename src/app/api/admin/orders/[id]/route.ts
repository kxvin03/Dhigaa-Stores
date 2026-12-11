import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/lib/orders';

type Params = { params: { id: string } };

class OrderInputError extends Error {}

const TEXT_FIELDS = ['trackingNumber', 'courierPartner', 'estimatedDelivery', 'notes'] as const;
const TEXT_LABELS: Record<(typeof TEXT_FIELDS)[number], string> = {
  trackingNumber: 'Tracking number',
  courierPartner: 'Courier partner',
  estimatedDelivery: 'Estimated delivery',
  notes: 'Notes',
};

/** Builds the update from the request body. Only keys that are sent are changed. */
function parseOrderUpdate(body: any): Prisma.OrderUpdateInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new OrderInputError('Send the order changes as a JSON object');
  }
  const data: Prisma.OrderUpdateInput = {};

  if (body.status !== undefined) {
    const status = String(body.status).trim().toUpperCase();
    if (!(ORDER_STATUSES as readonly string[]).includes(status)) {
      throw new OrderInputError(`Order status must be one of: ${ORDER_STATUSES.join(', ')}`);
    }
    data.status = status;
  }

  if (body.paymentStatus !== undefined) {
    const paymentStatus = String(body.paymentStatus).trim().toUpperCase();
    if (!(PAYMENT_STATUSES as readonly string[]).includes(paymentStatus)) {
      throw new OrderInputError(`Payment status must be one of: ${PAYMENT_STATUSES.join(', ')}`);
    }
    data.paymentStatus = paymentStatus;
  }

  for (let i = 0; i < TEXT_FIELDS.length; i++) {
    const key = TEXT_FIELDS[i];
    if (body[key] === undefined) continue;
    if (body[key] !== null && typeof body[key] !== 'string') {
      throw new OrderInputError(`${TEXT_LABELS[key]} must be text`);
    }
    const value = body[key] === null ? '' : body[key].trim();
    const max = key === 'notes' ? 2000 : 120;
    if (value.length > max) {
      throw new OrderInputError(`${TEXT_LABELS[key]} must be ${max} characters or fewer`);
    }
    data[key] = value || null; // blank clears the field
  }

  if (Object.keys(data).length === 0) {
    throw new OrderInputError('Nothing to update');
  }
  return data;
}

/** Update an order's fulfilment and payment details. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json().catch(() => {
      throw new OrderInputError('Send the order changes as a JSON object');
    });
    const data = parseOrderUpdate(body);
    const order = await prisma.order.update({
      where: { id: params.id },
      data,
      include: { orderItems: true, payment: true },
    });
    return NextResponse.json({ success: true, order });
  } catch (error) {
    if (error instanceof OrderInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    console.error('Error trying to update the order:', error);
    return NextResponse.json({ error: 'Could not update the order. Please try again.' }, { status: 500 });
  }
}
