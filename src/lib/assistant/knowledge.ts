/**
 * What the assistant knows about the store, built from the live admin settings
 * and the same facts shown on /faq, /shipping-and-returns and the service pages.
 * Edit the policy text here when those pages change.
 */
import { FAQS } from '@/data/faqs';
import { formatINR } from '@/lib/currency';
import type { StoreSettings } from '@/lib/storeConfigShared';

export const POLICY_TOPICS = [
  'shipping',
  'returns',
  'payment',
  'cod',
  'stitching',
  'care',
  'authenticity',
  'bookings',
  'contact',
] as const;
export type PolicyTopic = (typeof POLICY_TOPICS)[number];

/** Store pages the assistant may link to (relative paths only). */
export const STORE_PAGES: { path: string; label: string }[] = [
  { path: '/shop', label: 'All products (filter by fabric, occasion, colour, price)' },
  { path: '/collections/sarees', label: 'Silk and handloom sarees' },
  { path: '/collections/bridal-wear', label: 'Bridal wear' },
  { path: '/collections/salwar-suits', label: 'Salwar suits' },
  { path: '/collections/kurtis', label: 'Kurtis' },
  { path: '/collections/kids-pattu-pavadai', label: "Kids' pattu pavadai" },
  { path: '/collections/jewellery-accessories', label: 'Jewellery and accessories' },
  { path: '/gift-finder', label: 'Gift finder' },
  { path: '/custom-stitching', label: 'Custom blouse stitching (submit measurements)' },
  { path: '/bridal-booking', label: 'Bridal consultation booking' },
  { path: '/live-video-shopping', label: 'Live WhatsApp video shopping' },
  { path: '/home-trial', label: 'Home trial in Erode' },
  { path: '/visit-store', label: 'Visit the boutique' },
  { path: '/track-order', label: 'Track an order' },
  { path: '/shipping-and-returns', label: 'Shipping and returns' },
  { path: '/faq', label: 'FAQ' },
  { path: '/contact', label: 'Contact' },
  { path: '/cart', label: 'Cart' },
  { path: '/account', label: 'My account and orders' },
];

export function policyText(topic: PolicyTopic, s: StoreSettings): string {
  const free = formatINR(s.freeShippingThreshold);
  const fee = formatINR(s.shippingFee);
  switch (topic) {
    case 'shipping':
      return [
        `Free insured shipping on orders of ${free} or more; below that a flat ${fee} applies.`,
        'Pan-India delivery by insured courier (Bluedart, DTDC Express): usually 3 to 5 business days.',
        s.erodeSameDayEnabled
          ? 'Erode same-day delivery: orders placed before 1:00 PM for PIN codes 638001 to 638115 arrive the same evening.'
          : 'Erode same-day delivery is currently paused.',
        s.storePickupEnabled ? 'Free store pickup is available at the Erode atelier.' : '',
        `International orders: WhatsApp +${s.whatsapp}.`,
        'Details: /shipping-and-returns',
      ]
        .filter(Boolean)
        .join(' ');
    case 'returns':
      return [
        '7-day exchange window from the date of delivery.',
        'The saree must be unwashed, unpleated and unworn, with the original Silk Mark tags intact.',
        'Custom-stitched blouses and alterations are made to measure and cannot be returned unless there is a manufacturing defect.',
        `To start an exchange or report damage, WhatsApp the concierge on +${s.whatsapp} with the order ID (photos help for damage).`,
        'Details: /shipping-and-returns',
      ].join(' ');
    case 'payment':
      return [
        'Payments are processed by Razorpay: UPI (Google Pay, PhonePe, Paytm, BHIM), debit and credit cards (Visa, MasterCard, RuPay) and netbanking.',
        s.codEnabled ? `Cash on Delivery is available (COD fee ${formatINR(s.codFee)}).` : 'Cash on Delivery is currently not available.',
        s.storePickupEnabled ? 'Pay at store is available with store pickup.' : '',
        `If money was debited but no order confirmation arrived, the concierge checks it on WhatsApp (+${s.whatsapp}); share the payment reference.`,
      ]
        .filter(Boolean)
        .join(' ');
    case 'cod':
      return s.codEnabled
        ? `Cash on Delivery is available across India with a ${formatINR(s.codFee)} COD fee. Choose it at checkout.`
        : 'Cash on Delivery is currently not available; UPI, cards and netbanking are.';
    case 'stitching':
      return [
        'Custom blouse stitching by master tailors in Erode: ₹999, with pure cotton inner lining and double reinforced seams included.',
        'Turnaround is 3 to 4 days. Neckline and sleeve styles, including Maggam embroidery designs, are chosen on the stitching form.',
        'Submit measurements (bust, waist, sleeve length, neck depth) on /custom-stitching or during checkout; the tailor confirms on WhatsApp if anything needs adjusting.',
      ].join(' ');
    case 'care':
      return [
        'General tips. Silk sarees: dry clean only for the first few washes; store folded in a muslin or cotton cloth, refold every few months to protect the zari, keep away from perfume and direct sunlight.',
        'Cotton handlooms: gentle hand wash in cold water with mild detergent, dry in shade, starch optional.',
        'Each product page lists its own care instructions.',
      ].join(' ');
    case 'authenticity':
      return 'All silk sarees carry Silk Mark India certification from the Central Silk Board, Government of India, with a Silk Mark tag or QR code on each garment.';
    case 'bookings':
      return [
        'Bridal consultation in the boutique or on video: /bridal-booking.',
        'Live WhatsApp video shopping, where a stylist shows the saree, pallu and zari on camera: /live-video-shopping.',
        'Home trial in Erode, with up to 5 sarees brought to your home: /home-trial.',
        'Boutique visits (open daily 9:30 AM to 9:00 PM): /visit-store.',
      ].join(' ');
    case 'contact':
      return `Phone ${s.phone}, WhatsApp +${s.whatsapp}, email ${s.email}. Boutique: ${s.address}, open daily 9:30 AM to 9:00 PM.`;
  }
}

/**
 * Stable store brief for the system prompt. Kept deterministic (no dates or
 * per-request data) so it can be prompt-cached across shoppers.
 */
export function storeBrief(s: StoreSettings, categories: { name: string; slug: string }[]): string {
  const policies = POLICY_TOPICS.map((t) => `- ${t}: ${policyText(t, s)}`).join('\n');
  const faqs = FAQS.map((f) => `- Q: ${f.q}\n  A: ${f.a}`).join('\n');
  const pages = STORE_PAGES.map((p) => `- ${p.path}: ${p.label}`).join('\n');
  const cats = categories.map((c) => `${c.name} (${c.slug})`).join(', ');
  return `<store>
Name: ${s.storeName}, a handloom and silk boutique in Erode, Tamil Nadu. Ships across India.
Categories: ${cats}
Order numbers look like DHI-2026-AB12CD.

Policies:
${policies}

FAQ:
${faqs}

Pages you may link to (use these exact paths in markdown links):
${pages}
</store>`;
}
