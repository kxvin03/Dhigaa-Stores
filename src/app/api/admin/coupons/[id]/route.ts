import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { parseCouponInput } from '@/lib/coupons';
import { inputErrorResponse, readJsonObject } from '@/lib/formInput';

type Params = { params: { id: string } };

const MESSAGES = { notFound: 'Coupon not found', conflict: 'A coupon with that code already exists' };

/** Edit a coupon or toggle it (e.g. { isActive: false }). Only keys sent are changed. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await readJsonObject(req);
    const existing = await prisma.coupon.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: MESSAGES.notFound }, { status: 404 });

    const data = parseCouponInput(body, existing);
    const coupon = await prisma.coupon.update({ where: { id: params.id }, data });
    return NextResponse.json({ success: true, coupon });
  } catch (error) {
    return inputErrorResponse(error, 'save the coupon', MESSAGES);
  }
}

/** Orders keep the coupon code as plain text, so deleting a coupon never breaks order history. */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    await prisma.coupon.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return inputErrorResponse(error, 'delete the coupon', MESSAGES);
  }
}
