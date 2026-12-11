import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { inputErrorResponse } from '@/lib/formInput';

export const dynamic = 'force-dynamic';

/**
 * Everything the "Tailoring & Appointments" admin page needs: custom stitching
 * requests, bookings (bridal / video / home trial / store visit) and contact
 * enquiries, newest first.
 */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const [stitchingRequests, bookings, enquiries] = await Promise.all([
      prisma.stitchingRequest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 500,
        include: { order: { select: { orderNumber: true } } },
      }),
      prisma.booking.findMany({ orderBy: [{ date: 'asc' }, { createdAt: 'desc' }], take: 500 }),
      prisma.enquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 500 }),
    ]);
    return NextResponse.json({ stitchingRequests, bookings, enquiries });
  } catch (error) {
    return inputErrorResponse(error, 'load bookings');
  }
}
