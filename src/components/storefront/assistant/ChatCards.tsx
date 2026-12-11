'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, Loader2, MessageCircle, Package, ShoppingBag, Truck } from 'lucide-react';
import type { CatalogProduct } from '@/lib/catalog';
import { useAddToBag } from '@/lib/addToBag';
import { useCart } from '@/context/CartContext';
import { formatINR } from '@/lib/currency';
import type { TrackedOrder } from '@/lib/assistant/types';

/* ---------------- Product cards ---------------- */

function ProductCard({ product, onNavigate, onOpenBag }: { product: CatalogProduct; onNavigate?: () => void; onOpenBag?: () => void }) {
  const addToBag = useAddToBag();
  const { openDrawer } = useCart();
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'added'>('idle');
  const soldOut = product.stock <= 0;
  const href = `/products/${product.slug}`;

  const add = () => {
    const result = addToBag(product);
    if (result === 'added') setState('added');
    else if (result === 'needsOptions') {
      onNavigate?.();
      router.push(href);
    }
  };

  return (
    <div className="w-[156px] shrink-0 snap-start rounded-xl overflow-hidden bg-white dark:bg-[#281F1A] border border-secondary/25 flex flex-col">
      <Link href={href} onClick={onNavigate} className="block relative aspect-[4/5] bg-rt-soft overflow-hidden group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.images[0]?.alt || product.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {product.discountPercent ? (
          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#A3283C] text-white text-[9px] font-bold">
            {product.discountPercent}% OFF
          </span>
        ) : null}
        {soldOut && (
          <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[10px] font-semibold text-center py-1">Sold out</span>
        )}
      </Link>
      <div className="p-2 flex flex-col gap-1 flex-1">
        <Link href={href} onClick={onNavigate} className="text-[11px] font-semibold leading-snug text-espresso dark:text-cream line-clamp-2 hover:underline">
          {product.name}
        </Link>
        <div className="flex items-baseline gap-1.5">
          <span className="text-xs font-bold text-espresso dark:text-cream">{formatINR(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price ? (
            <span className="text-[10px] text-rt-muted line-through">{formatINR(product.compareAtPrice)}</span>
          ) : null}
        </div>
        <div className="mt-auto pt-1">
          {state === 'added' ? (
            <button
              type="button"
              onClick={() => {
                onOpenBag?.();
                openDrawer();
              }}
              className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold"
            >
              <Check className="w-3 h-3" /> Added · View bag
            </button>
          ) : (
            <button
              type="button"
              onClick={add}
              disabled={soldOut}
              className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-espresso text-cream dark:bg-secondary dark:text-[#1B1512] text-[10px] font-bold hover:bg-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ShoppingBag className="w-3 h-3" /> {soldOut ? 'Sold out' : product.variants.length > 1 ? 'Choose size' : 'Add to bag'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductCarousel({
  products,
  onNavigate,
  onOpenBag,
}: {
  products: CatalogProduct[];
  onNavigate?: () => void;
  onOpenBag?: () => void;
}) {
  if (!products.length) return null;
  return (
    <div className="dai-scroll -mx-1 px-1 pb-1.5 flex gap-2 overflow-x-auto snap-x snap-mandatory" aria-label="Suggested products">
      {products.map((p) => (
        <ProductCard key={p.slug} product={p} onNavigate={onNavigate} onOpenBag={onOpenBag} />
      ))}
    </div>
  );
}

/* ---------------- Order tracking ---------------- */

export function OrderLookupForm({
  initialOrderNumber,
  onFound,
}: {
  initialOrderNumber?: string;
  onFound: (order: TrackedOrder) => void;
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber ?? '');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/track-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, contact }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.order) throw new Error(data.error || 'Could not find that order.');
      onFound(data.order as TrackedOrder);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not find that order.');
    } finally {
      setLoading(false);
    }
  };

  const field =
    'w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#1E1714] border border-secondary/35 text-xs text-espresso dark:text-cream focus:outline-none focus:border-secondary';
  return (
    <form onSubmit={submit} className="rounded-xl border border-secondary/30 bg-cream/60 dark:bg-[#281F1A] p-3 space-y-2">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-espresso dark:text-cream">
        <Package className="w-3.5 h-3.5 text-secondary" /> Track your order securely
      </div>
      <input
        value={orderNumber}
        onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
        placeholder="Order number, e.g. DHI-2026-AB12CD"
        aria-label="Order number"
        required
        maxLength={30}
        className={field}
      />
      <input
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        placeholder="Phone or email used at checkout"
        aria-label="Phone or email used at checkout"
        required
        maxLength={120}
        autoComplete="tel"
        className={field}
      />
      {error && <p className="text-[11px] text-red-600 dark:text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-espresso text-cream dark:bg-secondary dark:text-[#1B1512] text-[11px] font-bold disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5" />}
        Check status
      </button>
      <p className="text-[10px] text-rt-muted">Your phone or email is only used to verify the order. It is not shared with the AI.</p>
    </form>
  );
}

const STEPS = ['PLACED', 'CONFIRMED', 'STITCHING', 'DISPATCHED', 'DELIVERED'];
const STEP_LABEL: Record<string, string> = {
  PLACED: 'Placed',
  CONFIRMED: 'Confirmed',
  STITCHING: 'In atelier',
  DISPATCHED: 'Dispatched',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURNED: 'Returned',
};

export function OrderCard({ order }: { order: TrackedOrder }) {
  const stopped = order.status === 'CANCELLED' || order.status === 'RETURNED';
  const current = STEPS.indexOf(order.status);
  return (
    <div className="rounded-xl border border-secondary/30 bg-white dark:bg-[#281F1A] p-3 space-y-3 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-rt-muted">Order</div>
          <div className="font-bold text-espresso dark:text-cream">{order.orderNumber}</div>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            stopped ? 'bg-red-100 text-red-700' : order.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-700' : 'bg-secondary/20 text-[#8A6A2E]'
          }`}
        >
          {STEP_LABEL[order.status] ?? order.status}
        </span>
      </div>

      {!stopped && (
        <ol className="flex items-center" aria-label="Order progress">
          {STEPS.map((step, i) => {
            const reached = current >= i;
            return (
              <li key={step} className="flex-1 flex flex-col items-center gap-1 relative">
                {i > 0 && (
                  <span className={`absolute top-[5px] right-1/2 w-full h-0.5 ${current >= i ? 'bg-secondary' : 'bg-secondary/20'}`} aria-hidden />
                )}
                <span className={`relative z-10 w-3 h-3 rounded-full border-2 ${reached ? 'bg-secondary border-secondary' : 'bg-white dark:bg-[#281F1A] border-secondary/30'}`} />
                <span className={`text-[9px] ${reached ? 'text-espresso dark:text-cream font-semibold' : 'text-rt-muted'}`}>{STEP_LABEL[step]}</span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="space-y-1 text-[11px] text-primary dark:text-blush">
        {order.courierPartner && (
          <div>
            Courier: <strong>{order.courierPartner}</strong>
            {order.trackingNumber ? ` · ${order.trackingNumber}` : ''}
          </div>
        )}
        {order.estimatedDelivery && (
          <div>
            Expected by: <strong>{new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
          </div>
        )}
        <div>
          {order.items.map((i) => `${i.quantity} × ${i.productName}`).join(', ')} · <strong>{formatINR(order.totalAmount)}</strong>
        </div>
      </div>
      <Link href="/track-order" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8A6A2E] dark:text-secondary hover:underline">
        Full tracking page <ExternalLink className="w-3 h-3" />
      </Link>
    </div>
  );
}

/* ---------------- Human handoff ---------------- */

export function HandoffButton({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#25D366] text-white text-[11px] font-bold shadow-sm hover:brightness-95"
    >
      <MessageCircle className="w-3.5 h-3.5 fill-white" /> {label}
    </a>
  );
}
