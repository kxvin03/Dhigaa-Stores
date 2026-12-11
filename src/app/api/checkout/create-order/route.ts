import { NextRequest, NextResponse } from 'next/server';
import { randomInt, randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getRazorpay, SIMULATED_PREFIX, testPaymentsAllowed } from '@/lib/razorpay';
import { isErodePincode } from '@/lib/utils';
import { getSession } from '@/lib/auth';
import { getStoreConfig } from '@/lib/storeConfig';
import { calculateShipping } from '@/lib/storeConfigShared';
import { evaluateCoupon } from '@/lib/coupons';
import { resolveAddOns } from '@/lib/addOns';
import { rateLimit } from '@/lib/rateLimit';
import {
  InputError,
  emailText,
  inputErrorResponse,
  optText,
  phoneText,
  readJsonObject,
  reqText,
} from '@/lib/formInput';

const MAX_LINES = 30;
const MAX_QTY_PER_LINE = 20;

// No 0/O/1/I so order numbers are easy to read out over the phone.
const ORDER_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/** e.g. DHI-2026-7K3QX9 (about 1 billion combinations per year). */
function newOrderNumber(): string {
  let suffix = '';
  for (let i = 0; i < 6; i++) suffix += ORDER_ALPHABET[randomInt(ORDER_ALPHABET.length)];
  return `DHI-${new Date().getFullYear()}-${suffix}`;
}

function parseAddress(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new InputError('Delivery address is required');
  }
  const a = value as Record<string, unknown>;
  const pincode = reqText(a.pincode, 'Pincode', { max: 6 });
  if (!/^\d{6}$/.test(pincode)) throw new InputError('Pincode must be 6 digits');
  return {
    name: optText(a.name, 'Name', { max: 100 }),
    phone: optText(a.phone, 'Phone', { max: 20 }),
    addressLine: optText(a.addressLine, 'Address', { max: 300 }),
    locality: optText(a.locality, 'Locality', { max: 120 }),
    city: optText(a.city, 'City', { max: 80 }),
    state: optText(a.state, 'State', { max: 80 }),
    pincode,
  };
}

export async function POST(req: NextRequest) {
  // 10 checkouts per 10 minutes per IP: plenty for a shopper, stops order spam.
  const limited = await rateLimit(req, 'create-order', {
    limit: 10,
    windowSec: 600,
    message: 'Too many checkout attempts. Please wait a few minutes and try again.',
  });
  if (limited) return limited;

  try {
    const body = await readJsonObject(req);
    const paymentMethod = body.paymentMethod; // 'RAZORPAY', 'COD', 'STORE_PICKUP'
    const requestedDelivery = body.deliveryMethod; // 'STANDARD', 'ERODE_SAMEDAY', 'STORE_PICKUP'

    // Delivery/payment rules and fees are set in Admin → Settings.
    const { settings } = await getStoreConfig();

    if (paymentMethod !== 'RAZORPAY' && paymentMethod !== 'COD' && paymentMethod !== 'STORE_PICKUP') {
      return NextResponse.json({ error: 'Please choose a payment method' }, { status: 400 });
    }
    if (paymentMethod === 'COD' && !settings.codEnabled) {
      return NextResponse.json({ error: 'Cash on delivery is currently unavailable. Please choose another payment method.' }, { status: 400 });
    }
    if (requestedDelivery === 'STORE_PICKUP' && !settings.storePickupEnabled) {
      return NextResponse.json({ error: 'Store pickup is currently unavailable. Please choose home delivery.' }, { status: 400 });
    }
    if (paymentMethod === 'STORE_PICKUP' && requestedDelivery !== 'STORE_PICKUP') {
      return NextResponse.json({ error: 'Pay at store is only available with store pickup' }, { status: 400 });
    }

    const items = body.items;
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Shopping cart is empty' }, { status: 400 });
    }
    if (items.length > MAX_LINES) {
      throw new InputError(`A single order can have at most ${MAX_LINES} items`);
    }

    const customerName = reqText(body.customerName, 'Name', { max: 100 });
    const customerPhone = phoneText(body.customerPhone) as string;
    const customerEmail = emailText(body.customerEmail, 'Email', false);
    const address = parseAddress(body.address);

    // 1. Calculate totals on the server - NEVER trust client prices.
    let subtotal = 0;
    const verifiedOrderItems: Prisma.OrderItemCreateWithoutOrderInput[] = [];

    for (const raw of items) {
      const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_LINE) {
        throw new InputError(`Quantity must be a whole number from 1 to ${MAX_QTY_PER_LINE}`);
      }

      const dbProduct =
        typeof item.productId === 'string'
          ? await prisma.product.findUnique({
              where: { id: item.productId },
              include: {
                variants: true,
                images: { orderBy: { displayOrder: 'asc' }, take: 1, select: { url: true } },
              },
            })
          : null;

      if (!dbProduct || !dbProduct.isPublished) {
        const label = typeof item.name === 'string' ? item.name.slice(0, 80) : 'An item in your bag';
        return NextResponse.json({ error: `${label} is no longer available` }, { status: 400 });
      }

      let itemPrice = dbProduct.price;
      let variant: (typeof dbProduct.variants)[number] | undefined;
      if (item.variantId) {
        variant = dbProduct.variants.find((v) => v.id === item.variantId);
        if (!variant) {
          return NextResponse.json(
            { error: `The selected option for ${dbProduct.name} is no longer available` },
            { status: 400 }
          );
        }
        itemPrice += variant.priceDelta || 0;
      }

      // Add-ons are priced from the server-side list, by code.
      const addOns = resolveAddOns(item.selectedAddOns);
      const addOnCost = addOns.reduce((sum, a) => sum + a.price, 0);

      subtotal += (itemPrice + addOnCost) * quantity;

      verifiedOrderItems.push({
        product: { connect: { id: dbProduct.id } },
        variantId: variant?.id ?? null,
        productName: dbProduct.name,
        variantTitle: variant ? [variant.color, variant.size].filter(Boolean).join(' · ') || null : null,
        price: itemPrice + addOnCost,
        quantity,
        addOnsJson: JSON.stringify(addOns.map(({ name, price }) => ({ name, price }))),
        imageUrl: variant?.imageUrl || dbProduct.images[0]?.url || null,
      });
    }

    // 2. Coupon Discount
    // Same rules as /api/coupons/validate (active, expiry, usage limit, minimum, cap).
    let discountAmount = 0;
    let appliedCoupon: { id: string; code: string } | null = null;
    const couponCode = optText(body.couponCode, 'Coupon code', { max: 40 });
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });
      const check = evaluateCoupon(coupon, subtotal);
      if (check.ok && coupon) {
        discountAmount = check.discount;
        appliedCoupon = { id: coupon.id, code: coupon.code };
      }
    }

    // 3. Shipping & Taxes
    const isErode = isErodePincode(address.pincode);
    const deliveryType: 'STANDARD' | 'ERODE_SAMEDAY' | 'STORE_PICKUP' =
      requestedDelivery === 'STORE_PICKUP'
        ? 'STORE_PICKUP'
        : isErode && settings.erodeSameDayEnabled
        ? 'ERODE_SAMEDAY'
        : 'STANDARD';
    const shippingAmount = calculateShipping(settings, subtotal, deliveryType);

    // 5% GST for silk textile in India
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const taxGst = Math.round(taxableAmount * 0.05);

    // COD handling fee
    const codFee = paymentMethod === 'COD' ? settings.codFee : 0;

    const totalAmount = Math.round(taxableAmount + taxGst + shippingAmount + codFee);

    // 4. For online payment, create the Razorpay order first, so a Razorpay
    //    outage never leaves an unpayable order behind.
    let orderNumber = newOrderNumber();
    let razorpayOrderId: string | null = null;
    if (paymentMethod === 'RAZORPAY') {
      const razorpay = getRazorpay();
      try {
        if (!razorpay) throw new Error('Razorpay keys are not configured');
        const rzpOrder = await razorpay.orders.create({
          amount: Math.round(totalAmount * 100), // in paise
          currency: 'INR',
          receipt: orderNumber,
          notes: { orderNumber },
        });
        razorpayOrderId = rzpOrder.id;
      } catch (rzpErr) {
        if (!testPaymentsAllowed()) {
          console.error('Razorpay order creation failed:', rzpErr);
          return NextResponse.json(
            { error: 'Online payment is temporarily unavailable. Please try again shortly or choose another payment method.' },
            { status: 502 }
          );
        }
        console.warn('Razorpay unavailable, using a simulated payment (dev only):', rzpErr);
        razorpayOrderId = `${SIMULATED_PREFIX}${randomUUID()}`;
      }
    }

    // 5. Create the order (retry if the random order number is already taken).
    const session = await getSession();
    let order: { id: string; orderNumber: string } | null = null;
    for (let attempt = 0; attempt < 3 && !order; attempt++) {
      try {
        order = await prisma.order.create({
          select: { id: true, orderNumber: true },
          data: {
            orderNumber,
            userId: session?.id || null,
            customerName,
            customerEmail: customerEmail || 'guest@dhigaafashions.com',
            customerPhone,
            status: 'PLACED',
            paymentStatus: 'PENDING',
            paymentMethod,
            totalAmount,
            subtotal,
            discountAmount,
            shippingAmount: shippingAmount + codFee,
            taxGst,
            couponCode: appliedCoupon?.code ?? null,
            deliveryType,
            estimatedDelivery:
              deliveryType === 'STORE_PICKUP'
                ? 'Ready for pickup within 2 hours'
                : deliveryType === 'ERODE_SAMEDAY'
                ? 'Today or Tomorrow (Express Erode Concierge)'
                : '3 - 5 Business Days across India',
            shippingAddressJson: JSON.stringify(address),
            orderItems: { create: verifiedOrderItems },
            ...(razorpayOrderId
              ? {
                  payment: {
                    create: {
                      razorpayOrderId,
                      amount: totalAmount,
                      status: 'CREATED',
                      method: 'RAZORPAY',
                    },
                  },
                }
              : {}),
          },
        });
      } catch (err) {
        const target = err instanceof Prisma.PrismaClientKnownRequestError ? String(err.meta?.target ?? '') : '';
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002' && target.includes('orderNumber') && !razorpayOrderId) {
          orderNumber = newOrderNumber();
          continue;
        }
        throw err;
      }
    }
    if (!order) throw new Error('Could not allocate an order number');

    // Count the coupon use (guarded so concurrent orders can't exceed the limit).
    if (appliedCoupon) {
      await prisma.coupon.updateMany({
        where: { id: appliedCoupon.id, usedCount: { lt: prisma.coupon.fields.usageLimit } },
        data: { usedCount: { increment: 1 } },
      });
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      totalAmount,
      razorpayOrderId,
      razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || null,
    });
  } catch (error) {
    return inputErrorResponse(error, 'place your order');
  }
}
