import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rateLimit';
import { evaluateCoupon } from '@/lib/coupons';

export async function POST(req: NextRequest) {
  // Stops coupon-code guessing: 20 tries per 10 minutes per IP.
  const limited = await rateLimit(req, 'coupon-validate', { limit: 20, windowSec: 600, message: 'Too many coupon attempts. Please wait a few minutes.' });
  if (limited) return limited;

  try {
    const body = await req.json().catch(() => ({}));
    const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
    const cartAmount = Number(body?.cartAmount);

    if (!code) {
      return NextResponse.json({ error: 'Please enter a coupon code' }, { status: 400 });
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    const result = evaluateCoupon(coupon, cartAmount);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      code: coupon!.code,
      discount: result.discount,
      message: `Coupon ${coupon!.code} applied successfully!`,
    });
  } catch (error) {
    console.error('Coupon validate error:', error);
    return NextResponse.json({ error: 'Failed to validate coupon' }, { status: 500 });
  }
}
