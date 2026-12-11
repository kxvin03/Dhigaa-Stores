import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { parseCouponInput } from '@/lib/coupons';
import { inputErrorResponse, readJsonObject } from '@/lib/formInput';

export const dynamic = 'force-dynamic';

const CONFLICT = 'A coupon with that code already exists';

/** All coupons: active ones first, then alphabetically by code. */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const coupons = await prisma.coupon.findMany({ orderBy: [{ isActive: 'desc' }, { code: 'asc' }] });
    return NextResponse.json({ coupons });
  } catch (error) {
    return inputErrorResponse(error, 'load coupons');
  }
}

/**
 * Create a coupon: { code, discountType: PERCENTAGE|FIXED, value, minOrderAmount?,
 * maxDiscount?, expiresAt? (YYYY-MM-DD), usageLimit?, isActive? }
 */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await readJsonObject(req);
    const data = parseCouponInput(body, null);
    const coupon = await prisma.coupon.create({ data: data as Prisma.CouponCreateInput });
    return NextResponse.json({ success: true, coupon });
  } catch (error) {
    return inputErrorResponse(error, 'create the coupon', { conflict: CONFLICT });
  }
}
