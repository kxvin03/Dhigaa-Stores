import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { InputError, inputErrorResponse, numberValue, oneOf, optText, readJsonObject } from '@/lib/formInput';

const STITCHING_STATUSES = ['PENDING', 'MEASUREMENTS_CONFIRMED', 'STITCHING', 'READY', 'DISPATCHED'] as const;

type Params = { params: { id: string } };

/**
 * Update a custom stitching request. Only keys sent are changed:
 * { status?, assignedTailor? (empty = unassigned), priceEstimate? }
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await readJsonObject(req);
    const data: { status?: string; assignedTailor?: string | null; priceEstimate?: number } = {};

    if ('status' in body) data.status = oneOf(body.status, 'Status', STITCHING_STATUSES);
    if ('assignedTailor' in body) data.assignedTailor = optText(body.assignedTailor, 'Tailor name', { max: 100 });
    if ('priceEstimate' in body) {
      data.priceEstimate = numberValue(body.priceEstimate, 'Price estimate', { min: 0, max: 1_000_000 })!;
    }
    if (Object.keys(data).length === 0) throw new InputError('Nothing to update');

    const stitchingRequest = await prisma.stitchingRequest.update({
      where: { id: params.id },
      data,
      include: { order: { select: { orderNumber: true } } },
    });
    return NextResponse.json({ success: true, stitchingRequest });
  } catch (error) {
    return inputErrorResponse(error, 'update the stitching request', { notFound: 'Stitching request not found' });
  }
}
