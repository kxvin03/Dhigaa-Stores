'use client';

import { Truck, HandCoins, ShieldCheck, Scissors } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { formatINR } from '@/lib/currency';

/** Free shipping / COD / secure payment / stitching badges. Shipping and COD come from store settings. */
export default function TrustStrip({ className = '' }: { className?: string }) {
  const settings = useStoreSettings();
  const items = [
    { icon: Truck, title: 'Free shipping', text: `On orders above ${formatINR(settings.freeShippingThreshold)}` },
    settings.codEnabled
      ? { icon: HandCoins, title: 'Cash on delivery', text: 'Pay when your order arrives' }
      : null,
    { icon: ShieldCheck, title: 'Secure payments', text: 'UPI, cards and net banking via Razorpay' },
    { icon: Scissors, title: 'Blouse stitching', text: 'Made to your measurements' },
  ].filter(Boolean) as { icon: typeof Truck; title: string; text: string }[];

  return (
    <section aria-label="Why shop with us" className={`border-y border-line bg-rt-bg ${className}`}>
      <ul className="retail-container grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
            <Icon className="h-7 w-7 shrink-0 text-rt-text" aria-hidden />
            <div>
              <p className="text-sm font-semibold text-rt-text">{title}</p>
              <p className="text-xs text-rt-text/65">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
