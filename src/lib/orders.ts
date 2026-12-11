/**
 * Shared order helpers used by the admin order/dashboard/customer APIs and pages,
 * and by the public order tracker. Safe to import from client components.
 */

export const ORDER_STATUSES = [
  'PLACED',
  'CONFIRMED',
  'STITCHING',
  'DISPATCHED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
] as const;

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const;

/** Orders that still need work before they leave the atelier. */
export const AWAITING_DISPATCH_STATUSES = ['PLACED', 'CONFIRMED', 'STITCHING'];

type RevenueFields = {
  status: string;
  paymentStatus: string;
  paymentMethod: string;
};

/**
 * Revenue rule: an order counts towards sales when it is not CANCELLED or RETURNED and either
 *  - the payment was received (paymentStatus PAID), or
 *  - it is a pay-later order (COD or STORE_PICKUP) whose payment hasn't FAILED or been REFUNDED.
 * Unpaid online (Razorpay) orders are abandoned/pending checkouts and are not counted.
 */
export function countsAsRevenue(order: RevenueFields): boolean {
  if (order.status === 'CANCELLED' || order.status === 'RETURNED') return false;
  if (order.paymentStatus === 'PAID') return true;
  const payLater = order.paymentMethod === 'COD' || order.paymentMethod === 'STORE_PICKUP';
  return payLater && order.paymentStatus !== 'FAILED' && order.paymentStatus !== 'REFUNDED';
}

export type ShippingAddress = {
  name?: string;
  phone?: string;
  addressLine?: string;
  locality?: string;
  city?: string;
  state?: string;
  pincode?: string;
};

/** Orders store the address as a JSON string; never throws. */
export function parseShippingAddress(json: string | null | undefined): ShippingAddress {
  if (!json) return {};
  try {
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    // Older/hand-entered orders may hold a plain-text address.
    return { addressLine: String(json) };
  }
}

export function formatShippingAddress(json: string | null | undefined): string {
  const a = parseShippingAddress(json);
  const tail = [a.state, a.pincode].filter(Boolean).join(' ');
  return [a.addressLine, a.locality, a.city, tail].filter(Boolean).join(', ');
}

/** Add-on names from an OrderItem.addOnsJson string (array of { name, price }). */
export function parseAddOns(json: string | null | undefined): { name: string; price: number }[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((a) => a && typeof a === 'object' && a.name)
      .map((a) => ({ name: String(a.name), price: Number(a.price) || 0 }));
  } catch {
    return [];
  }
}

/** Digits only, with India's country code added to bare 10-digit numbers (for wa.me links). */
export function whatsappNumber(phone: string | null | undefined): string {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function deliveryTypeLabel(type: string): string {
  if (type === 'ERODE_SAMEDAY') return 'Erode Same-Day';
  if (type === 'STORE_PICKUP') return 'Store Pickup';
  return 'Courier (India)';
}

export function formatOrderDate(value: string | Date): string {
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type InvoiceStore = { storeName: string; address: string; gstin: string; phone: string; email: string };

type InvoiceOrder = {
  orderNumber: string;
  createdAt: string | Date;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddressJson: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discountAmount?: number;
  couponCode?: string | null;
  shippingAmount?: number;
  taxGst?: number;
  totalAmount: number;
  orderItems: {
    productName: string;
    variantTitle?: string | null;
    price: number;
    quantity: number;
    addOnsJson?: string | null;
  }[];
};

const rupees = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** Plain-text GST invoice for an order, using the store details from Admin → Settings. */
export function buildInvoiceText(order: InvoiceOrder, store: InvoiceStore): string {
  const itemLines: string[] = [];
  for (let i = 0; i < order.orderItems.length; i++) {
    const item = order.orderItems[i];
    const name = item.variantTitle ? `${item.productName} (${item.variantTitle})` : item.productName;
    const lineTotal = Number(item.price) * Number(item.quantity);
    itemLines.push(
      `${String(name).substring(0, 44).padEnd(44)} ${String(item.quantity).padStart(3)}   ${rupees(lineTotal).padStart(12)}`
    );
    const addOns = parseAddOns(item.addOnsJson);
    for (let j = 0; j < addOns.length; j++) {
      itemLines.push(`  incl. ${addOns[j].name} (${rupees(addOns[j].price)})`.substring(0, 64));
    }
  }

  const center = (s: string) => ' '.repeat(Math.max(0, Math.floor((64 - s.length) / 2))) + s;
  const discount = order.discountAmount || 0;
  const shipping = order.shippingAmount || 0;
  const isPaid = order.paymentStatus === 'PAID';

  return [
    '================================================================',
    center(`${store.storeName.toUpperCase()} - TAX INVOICE`),
    center('where every thread has a story'),
    center(store.address),
    center(`GSTIN: ${store.gstin}  |  Ph: ${store.phone}`),
    '================================================================',
    '',
    `Invoice No : ${order.orderNumber}`,
    `Date       : ${formatOrderDate(order.createdAt)}`,
    '',
    '--- Billed To ---',
    `Name       : ${order.customerName}`,
    `Address    : ${formatShippingAddress(order.shippingAddressJson) || '-'}`,
    `Phone      : ${order.customerPhone}`,
    `Email      : ${order.customerEmail}`,
    `Payment    : ${order.paymentMethod} (${order.paymentStatus})`,
    '',
    '----------------------------------------------------------------',
    'Item Description                             Qty   Amount (INR)',
    '----------------------------------------------------------------',
    ...itemLines,
    '',
    '----------------------------------------------------------------',
    `${'Subtotal:'.padEnd(50)} ${rupees(order.subtotal)}`,
    ...(discount
      ? [`${(order.couponCode ? `Discount (${order.couponCode}):` : 'Discount:').padEnd(50)} -${rupees(discount)}`]
      : []),
    `${'Shipping & Handling:'.padEnd(50)} ${shipping ? rupees(shipping) : 'FREE'}`,
    `${'GST (5% Silk Handloom):'.padEnd(50)} ${rupees(order.taxGst || 0)}`,
    '================================================================',
    `${(isPaid ? 'TOTAL PAID:' : 'TOTAL DUE:').padEnd(50)} ${rupees(order.totalAmount)}`,
    '================================================================',
    '',
    `Thank you for celebrating South Indian heritage with ${store.storeName}.`,
    `Contact: ${store.phone} | ${store.email}`,
  ].join('\n');
}

/** Triggers a browser download of the invoice text. Client-side only. */
export function downloadInvoice(order: InvoiceOrder, store: InvoiceStore): void {
  const blob = new Blob([buildInvoiceText(order, store)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Dhigaa_Invoice_${order.orderNumber}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
