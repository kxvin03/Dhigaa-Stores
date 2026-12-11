import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { inputErrorResponse, oneOf, readJsonObject } from '@/lib/formInput';

const BOOKING_STATUSES = ['CONFIRMED', 'COMPLETED', 'CANCELLED'] as const;

type Params = { params: { id: string } };

/** Update a booking's status: { status: CONFIRMED | COMPLETED | CANCELLED }. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await readJsonObject(req);
    const status = oneOf(body.status, 'Status', BOOKING_STATUSES);
    const booking = await prisma.booking.update({ where: { id: params.id }, data: { status } });
    return NextResponse.json({ success: true, booking });
  } catch (error) {
    return inputErrorResponse(error, 'update the booking', { notFound: 'Booking not found' });
  }
}
