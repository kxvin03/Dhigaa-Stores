/**
 * Coupon rules shared by the storefront validator, checkout and the admin editor.
 */
import type { Coupon } from '@prisma/client';
import { InputError, numberValue, oneOf, optText, reqText, todayInIndia } from './formInput';

export const DISCOUNT_TYPES = ['PERCENTAGE', 'FIXED'] as const;

export type CouponCheck = { ok: true; discount: number } | { ok: false; error: string };

/**
 * Decides whether a coupon can be used on a cart of `cartAmount` right now and
 * how much it takes off. Honours isActive, expiresAt, usageLimit/usedCount,
 * minOrderAmount and maxDiscount. The discount never exceeds the cart amount.
 */
export function evaluateCoupon(coupon: Coupon | null, cartAmount: number, now: Date = new Date()): CouponCheck {
  if (!coupon || !coupon.isActive) return { ok: false, error: 'Invalid or expired coupon code' };
  if (coupon.expiresAt && coupon.expiresAt.getTime() < now.getTime()) {
    return { ok: false, error: 'This coupon code has expired' };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, error: 'This coupon code has reached its usage limit' };
  }
  if (!Number.isFinite(cartAmount) || cartAmount <= 0) {
    return { ok: false, error: 'Add items to your bag before applying a coupon' };
  }
  if (cartAmount < coupon.minOrderAmount) {
    return {
      ok: false,
      error: `This code requires a minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')}`,
    };
  }

  let discount =
    coupon.discountType === 'PERCENTAGE' ? (cartAmount * coupon.value) / 100 : coupon.value;
  if (coupon.maxDiscount && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
  discount = Math.min(Math.round(discount), Math.round(cartAmount));
  return { ok: true, discount };
}

/** "2026-12-31" → end of that day in India (23:59:59.999 IST). */
export function expiryFromDate(ymd: string): Date {
  return new Date(`${ymd}T23:59:59.999+05:30`);
}

type Body = Record<string, unknown>;

/**
 * Validates an admin coupon create (existing = null) or partial update.
 * Only keys present in `body` are written on update; cross-field rules
 * (percentage ≤ 100) are checked against the merged result.
 */
export function parseCouponInput(body: Body, existing: Coupon | null) {
  const has = (key: string) => key in body;
  const creating = !existing;
  const data: {
    code?: string;
    discountType?: string;
    value?: number;
    minOrderAmount?: number;
    maxDiscount?: number | null;
    expiresAt?: Date | null;
    usageLimit?: number;
    isActive?: boolean;
  } = {};

  if (creating || has('code')) {
    const code = reqText(body.code, 'Coupon code', { max: 30 }).toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
      throw new InputError('Coupon code must be 3–30 letters, numbers, - or _ (no spaces)');
    }
    data.code = code;
  }

  if (creating || has('discountType')) {
    data.discountType = oneOf(body.discountType ?? 'PERCENTAGE', 'Discount type', DISCOUNT_TYPES);
  }

  if (creating || has('value')) {
    const value = numberValue(body.value, 'Discount value', { min: 0 })!;
    if (value <= 0) throw new InputError('Discount value must be more than 0');
    data.value = value;
  }

  if (creating || has('minOrderAmount')) {
    data.minOrderAmount = numberValue(body.minOrderAmount ?? 0, 'Minimum order amount', { min: 0, optional: true }) ?? 0;
  }

  if (has('maxDiscount')) {
    const max = numberValue(body.maxDiscount, 'Maximum discount', { min: 0, optional: true });
    if (max !== null && max <= 0) throw new InputError('Maximum discount must be more than 0 (or left empty)');
    data.maxDiscount = max;
  }

  if (has('expiresAt')) {
    const raw = optText(body.expiresAt, 'Expiry date', { max: 40 });
    if (!raw) {
      data.expiresAt = null;
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const parsed = new Date(`${raw}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
        throw new InputError('Expiry date is not a real calendar date');
      }
      if (creating && raw < todayInIndia()) throw new InputError('Expiry date cannot be in the past');
      data.expiresAt = expiryFromDate(raw);
    } else {
      const parsed = new Date(raw);
      if (Number.isNaN(parsed.getTime())) throw new InputError('Expiry date must be a date in YYYY-MM-DD format');
      if (creating && parsed.getTime() < Date.now()) throw new InputError('Expiry date cannot be in the past');
      data.expiresAt = parsed;
    }
  }

  if (creating || has('usageLimit')) {
    data.usageLimit =
      numberValue(body.usageLimit ?? 1000, 'Usage limit', { integer: true, min: 1, max: 1_000_000, optional: true }) ??
      1000;
  }

  if (has('isActive')) {
    if (typeof body.isActive !== 'boolean') throw new InputError('Active must be true or false');
    data.isActive = body.isActive;
  }

  const type = data.discountType ?? existing?.discountType;
  const value = data.value ?? existing?.value ?? 0;
  if (type === 'PERCENTAGE' && value > 100) throw new InputError('A percentage discount cannot be more than 100%');
  // A cap only makes sense for percentage discounts.
  if (type === 'FIXED' && (has('maxDiscount') || has('discountType'))) data.maxDiscount = null;

  return data;
}
