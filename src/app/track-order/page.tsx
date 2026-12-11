'use client';

import React, { useState } from 'react';
import { Search, Phone, AlertCircle } from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { formatOrderDate } from '@/lib/orders';

type TrackedOrder = {
  orderNumber: string;
  createdAt: string;
  customerFirstName: string;
  city: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryType: string;
  trackingNumber: string | null;
  courierPartner: string | null;
  estimatedDelivery: string | null;
  totalAmount: number;
  items: {
    productName: string;
    variantTitle: string | null;
    quantity: number;
    price: number;
    imageUrl: string | null;
    addOns: string[];
  }[];
};

const STAGES = ['Order Placed', 'Confirmed by Atelier', 'Tailoring & Quality Check', 'Dispatched', 'Delivered'];
const STATUS_STEP: Record<string, number> = {
  PLACED: 0,
  CONFIRMED: 1,
  STITCHING: 2,
  DISPATCHED: 3,
  DELIVERED: 4,
};

const deliveryMethod = (type: string) =>
  type === 'ERODE_SAMEDAY'
    ? 'Erode Same-Day Delivery Concierge'
    : type === 'STORE_PICKUP'
    ? 'Store Pickup at Erode'
    : 'Insured Courier Express';

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/track-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ orderNumber: orderNumber.trim(), contact: contact.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not look up the order. Please try again.');
      setResult(data.order);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const step = result ? STATUS_STEP[result.status] : undefined;
  const closed = result && step === undefined; // CANCELLED / RETURNED
  const firstItem = result?.items[0];
  const stages = STAGES.map((name, i) => {
    const done = step !== undefined && i <= step;
    const active = step !== undefined && i === step + 1;
    let time = 'Pending';
    if (done) time = i === 0 && result ? formatOrderDate(result.createdAt) : 'Completed';
    else if (active) time = 'In Progress';
    return { name, done, active, time };
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="text-center max-w-xl mx-auto space-y-3">
        <h1 className="font-serif text-3xl md:text-5xl font-bold text-espresso dark:text-cream">
          Track Your Atelier Order
        </h1>
        <p className="text-xs md:text-sm text-primary dark:text-blush">
          Enter your Dhigaa Order Number (e.g. DHI-2026-7K3QX9) and the phone number or email you used at checkout to
          follow tailoring and dispatch progress.
        </p>
      </div>

      <form onSubmit={handleTrack} className="max-w-md mx-auto space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order Number (e.g. DHI-2026-7K3QX9)"
            aria-label="Order number"
            className="w-full pl-10 pr-4 py-3 rounded-full border border-secondary/40 bg-white dark:bg-[#1E1714] text-xs font-mono uppercase text-espresso dark:text-cream focus:outline-none focus:border-secondary"
          />
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Phone or email used at checkout"
              aria-label="Phone number or email used at checkout"
              autoComplete="email"
              className="w-full pl-10 pr-4 py-3 rounded-full border border-secondary/40 bg-white dark:bg-[#1E1714] text-xs text-espresso dark:text-cream focus:outline-none focus:border-secondary"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-full bg-espresso dark:bg-secondary text-white dark:text-[#1B1512] text-xs font-semibold hover:bg-primary transition-colors disabled:opacity-60"
          >
            {loading ? 'Tracking…' : 'Track'}
          </button>
        </div>
      </form>

      {error && (
        <div className="max-w-md mx-auto p-3.5 rounded-2xl border border-red-300 dark:border-red-500/50 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-6 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-secondary/20 gap-2">
            <div>
              <span className="font-mono text-sm font-bold text-secondary">{result.orderNumber}</span>
              <h3 className="font-serif text-lg font-bold text-espresso dark:text-cream">
                {firstItem ? firstItem.productName : 'Your order'}
                {result.items.length > 1 && (
                  <span className="text-sm font-normal text-primary dark:text-blush">
                    {' '}
                    + {result.items.length - 1} more
                  </span>
                )}
              </h3>
              <span className="text-[10px] text-primary dark:text-blush">
                {result.customerFirstName && `For ${result.customerFirstName} · `}Placed {formatOrderDate(result.createdAt)}
              </span>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-[10px] text-primary dark:text-blush block">Tracking No:</span>
              <span className="font-mono text-xs font-bold text-white bg-espresso px-2 py-0.5 rounded">
                {result.trackingNumber || 'Assigned at dispatch'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-primary dark:text-blush">
            <div>
              <span className="font-bold text-espresso dark:text-cream block">Delivery Method:</span>
              <span>
                {deliveryMethod(result.deliveryType)}
                {result.courierPartner ? ` · ${result.courierPartner}` : ''}
              </span>
            </div>
            <div>
              <span className="font-bold text-espresso dark:text-cream block">Estimated Arrival:</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                {result.status === 'DELIVERED' ? 'Delivered' : result.estimatedDelivery || 'To be confirmed'}
              </span>
            </div>
            <div>
              <span className="font-bold text-espresso dark:text-cream block">Order Total:</span>
              <span>
                {formatINR(result.totalAmount)} · {result.paymentMethod === 'COD' ? 'Cash on Delivery' : result.paymentMethod}{' '}
                ({result.paymentStatus})
              </span>
            </div>
          </div>

          {closed ? (
            <div className="p-4 rounded-2xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-200">
              This order has been <strong>{result.status.toLowerCase()}</strong>. For help, please contact the Dhigaa
              Atelier concierge.
            </div>
          ) : (
            <div className="pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-secondary mb-4">
                Order Progress
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {stages.map((st, idx) => (
                  <div key={idx} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                        st.done
                          ? 'bg-emerald-500 text-white border-emerald-600'
                          : st.active
                          ? 'bg-secondary text-[#1B1512] border-secondary animate-pulse font-bold'
                          : 'bg-gray-200 dark:bg-gray-800 text-gray-400 border-gray-300 dark:border-gray-700'
                      }`}
                    >
                      {st.done ? '✓' : idx + 1}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-espresso dark:text-cream">{st.name}</div>
                      <div className="text-[10px] text-primary dark:text-blush/80">{st.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-secondary/20">
            <h4 className="text-xs font-bold uppercase tracking-wider text-secondary my-3">Items</h4>
            <ul className="space-y-2">
              {result.items.map((item, idx) => (
                <li key={idx} className="flex justify-between gap-4 text-xs text-primary dark:text-blush">
                  <div className="min-w-0">
                    <div className="font-semibold text-espresso dark:text-cream">{item.productName}</div>
                    {item.variantTitle && <div className="text-[10px]">{item.variantTitle}</div>}
                    {item.addOns.length > 0 && (
                      <div className="text-[10px] text-secondary">+ {item.addOns.join(', ')}</div>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    {item.quantity} &times; {formatINR(item.price)}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
