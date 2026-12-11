'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  CheckCircle2,
  Package,
  Truck,
  FileText,
  MessageCircle,
  ArrowRight,
  Sparkles,
  Scissors,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import confetti from 'canvas-confetti';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { downloadInvoice, formatOrderDate, formatShippingAddress, parseAddOns } from '@/lib/orders';

const STATUS_STEP: Record<string, number> = {
  PLACED: 0,
  CONFIRMED: 1,
  STITCHING: 2,
  DISPATCHED: 3,
  DELIVERED: 4,
};

export default function OrderSuccessPage() {
  const params = useParams();
  const orderId = String(Array.isArray(params.orderId) ? params.orderId[0] : params.orderId || '');
  const store = useStoreSettings();

  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(res.status === 404 ? 'not-found' : data.error || 'Could not load your order');
        if (cancelled) return;
        setOrder(data.order);
        // Fire celebratory confetti once the order is confirmed to exist
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#B8924A', '#6A5446', '#D4AF37', '#E8D5C8'],
          });
        } catch {}
      } catch (e: any) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center text-xs text-primary dark:text-blush">
        Loading your order…
      </div>
    );
  }

  if (error || !order) {
    const notFound = error === 'not-found';
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-secondary/15 border border-secondary/40 text-secondary flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-2xl md:text-3xl font-bold text-espresso dark:text-cream">
          {notFound ? 'We couldn’t find that order' : 'Something went wrong'}
        </h1>
        <p className="text-xs md:text-sm text-primary dark:text-blush">
          {notFound
            ? 'This confirmation link is invalid or has expired. You can still look up your order with your order number and the phone or email used at checkout.'
            : error}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/track-order"
            className="px-4 py-2.5 rounded-full bg-espresso dark:bg-secondary text-white dark:text-[#1B1512] font-semibold text-xs hover:bg-primary transition-all shadow"
          >
            Track an Order
          </Link>
          <a
            href={whatsappUrl(store, `Vanakkam ${store.storeName}! I need help finding my order.`)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#25D366] text-white font-semibold text-xs hover:bg-[#20ba5a] transition-all shadow"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Ask on WhatsApp</span>
          </a>
        </div>
      </div>
    );
  }

  const items: any[] = order.orderItems || [];
  const isPaid = order.paymentStatus === 'PAID';
  const payLater = order.paymentMethod === 'COD' || order.paymentMethod === 'STORE_PICKUP';
  const closed = order.status === 'CANCELLED' || order.status === 'RETURNED';
  const step = STATUS_STEP[order.status] ?? 0;

  let badge = 'Order Received';
  if (closed) badge = `Order ${order.status === 'CANCELLED' ? 'Cancelled' : 'Returned'}`;
  else if (isPaid) badge = 'Payment Verified & Confirmed';
  else if (order.paymentStatus === 'FAILED') badge = 'Payment Failed — Please Contact Us';
  else if (order.paymentStatus === 'REFUNDED') badge = 'Payment Refunded';
  else if (payLater) badge = order.paymentMethod === 'COD' ? 'Confirmed — Pay on Delivery' : 'Confirmed — Pay at Store Pickup';
  else badge = 'Order Received — Payment Pending';

  const rawSteps = [
    { label: 'Order Placed', icon: CheckCircle2, done: true, doneTime: formatOrderDate(order.createdAt) },
    {
      label: payLater ? 'Order Confirmed' : 'Payment Confirmed',
      icon: CheckCircle2,
      done: step >= 1 || isPaid,
      doneTime: isPaid && order.paymentMethod === 'RAZORPAY' ? 'Razorpay Verified' : 'Completed',
    },
    { label: 'Master Tailor & Stitching', icon: Scissors, done: step >= 2, doneTime: 'Completed' },
    { label: 'Dispatched from Erode', icon: Truck, done: step >= 3, doneTime: 'Completed' },
    { label: 'Delivered', icon: Package, done: step >= 4, doneTime: 'Completed' },
  ];
  const firstPending = rawSteps.findIndex((s) => !s.done);
  const steps = rawSteps.map((s, idx) => ({
    ...s,
    active: !closed && idx === firstPending,
    time: s.done
      ? s.doneTime
      : idx === firstPending && !closed
      ? 'In Progress'
      : idx === 4 && order.estimatedDelivery
      ? order.estimatedDelivery
      : 'Pending',
  }));

  const addressText = formatShippingAddress(order.shippingAddressJson);
  const trackingText = [order.courierPartner, order.trackingNumber].filter(Boolean).join(' · ');

  const handleDownloadInvoice = () => downloadInvoice(order, store);

  const whatsappMessage =
    `Vanakkam ${store.storeName}! I placed order *${order.orderNumber}*` +
    (items[0] ? ` for *${items[0].productName}*${items.length > 1 ? ` and ${items.length - 1} more` : ''}` : '') +
    `. Please share live tailoring / dispatch status updates on WhatsApp.`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
      {/* Success Hero */}
      <div className="text-center space-y-4">
        <div
          className={`w-20 h-20 rounded-full border-2 flex items-center justify-center mx-auto shadow-luxury ${
            closed || order.paymentStatus === 'FAILED'
              ? 'bg-red-100 dark:bg-red-950/60 border-red-500 text-red-600 dark:text-red-400'
              : 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-500 text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {closed || order.paymentStatus === 'FAILED' ? (
            <AlertCircle className="w-10 h-10" />
          ) : isPaid || payLater ? (
            <CheckCircle2 className="w-10 h-10" />
          ) : (
            <Clock className="w-10 h-10" />
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/40 text-xs font-semibold text-secondary">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{badge}</span>
        </div>

        <h1 className="font-serif text-3xl md:text-5xl font-bold text-espresso dark:text-cream">
          Thank You for Celebrating Heritage
        </h1>

        <p className="text-xs md:text-sm text-primary dark:text-blush max-w-lg mx-auto leading-relaxed">
          Your order <strong className="text-secondary">{order.orderNumber}</strong> has been received by our Erode
          master artisans. Keep this order number handy — you can{' '}
          <Link href="/track-order" className="text-secondary underline">
            track it anytime
          </Link>{' '}
          with the phone or email you used at checkout.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={handleDownloadInvoice}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-espresso dark:bg-secondary text-white dark:text-[#1B1512] font-semibold text-xs hover:bg-primary transition-all shadow"
          >
            <FileText className="w-4 h-4" />
            <span>Download GST Tax Invoice</span>
          </button>

          <a
            href={whatsappUrl(store, whatsappMessage)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#25D366] text-white font-semibold text-xs hover:bg-[#20ba5a] transition-all shadow"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Get WhatsApp Tracking Updates</span>
          </a>
        </div>
      </div>

      {/* Live Order Timeline */}
      <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-6">
        <h2 className="font-serif text-lg font-bold text-espresso dark:text-cream flex flex-wrap gap-2 items-center justify-between">
          <span>Live Fulfillment Timeline</span>
          <span className="text-xs font-mono text-secondary font-bold">
            Tracking: {trackingText || 'Assigned at dispatch'}
          </span>
        </h2>

        {closed ? (
          <div className="p-4 rounded-2xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-200">
            This order has been <strong>{order.status.toLowerCase()}</strong>. For help, contact us on {store.phone}.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            {steps.map((s, idx) => {
              const Icon = s.icon;
              return (
                <div key={idx} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${
                      s.done
                        ? 'bg-emerald-500 text-white border-emerald-600'
                        : s.active
                        ? 'bg-secondary text-[#1B1512] border-secondary animate-pulse'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-400 border-gray-300 dark:border-gray-700'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-espresso dark:text-cream">{s.label}</div>
                    <div className="text-[10px] text-primary dark:text-blush/80">{s.time}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Summary & Destination */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-3">
          <h3 className="font-serif text-base font-bold text-espresso dark:text-cream flex items-center gap-2">
            <Truck className="w-4 h-4 text-secondary" />
            <span>{order.deliveryType === 'STORE_PICKUP' ? 'Store Pickup' : 'Delivery Destination'}</span>
          </h3>
          <div className="text-xs space-y-1 text-primary dark:text-blush">
            <p className="font-semibold text-espresso dark:text-cream">{order.customerName}</p>
            <p>{order.deliveryType === 'STORE_PICKUP' ? store.address : addressText || '-'}</p>
            <p>Phone: {order.customerPhone}</p>
            <p>Placed: {formatOrderDate(order.createdAt)}</p>
            {order.estimatedDelivery && (
              <div className="pt-2 text-emerald-700 dark:text-emerald-400 font-semibold">{order.estimatedDelivery}</div>
            )}
          </div>
        </div>

        <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-3">
          <h3 className="font-serif text-base font-bold text-espresso dark:text-cream">
            {isPaid ? 'Total Paid' : 'Order Total'}
          </h3>
          <div className="space-y-1.5 text-xs text-primary dark:text-blush">
            {items.map((item) => {
              const addOns = parseAddOns(item.addOnsJson);
              return (
                <div key={item.id} className="flex justify-between gap-3">
                  <span className="min-w-0">
                    {item.productName}
                    {item.quantity > 1 ? ` × ${item.quantity}` : ''}
                    {item.variantTitle && <span className="block text-[10px] opacity-80">{item.variantTitle}</span>}
                    {addOns.length > 0 && (
                      <span className="block text-[10px] text-secondary">
                        incl. {addOns.map((a) => a.name).join(', ')}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0">{formatINR(item.price * item.quantity)}</span>
                </div>
              );
            })}
            {order.discountAmount > 0 && (
              <div className="flex justify-between">
                <span>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                <span>-{formatINR(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>GST (5%)</span>
              <span>{formatINR(order.taxGst)}</span>
            </div>
            <div className="flex justify-between">
              <span>{order.paymentMethod === 'COD' ? 'Shipping & COD Handling' : 'Shipping'}</span>
              {order.shippingAmount > 0 ? (
                <span>{formatINR(order.shippingAmount)}</span>
              ) : (
                <span className="text-emerald-600 font-semibold">FREE</span>
              )}
            </div>
            <div className="pt-2 border-t border-secondary/20 flex justify-between font-bold text-sm text-espresso dark:text-cream">
              <span>Grand Total</span>
              <span className="font-serif text-lg text-secondary">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center pt-6">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-secondary hover:underline"
        >
          <span>Continue Exploring Creations</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
