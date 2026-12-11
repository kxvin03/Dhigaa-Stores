'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Script from 'next/script';
import {
  ShieldCheck,
  CreditCard,
  Truck,
  MapPin,
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatINR } from '@/lib/currency';
import { isErodePincode } from '@/lib/utils';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { calculateShipping } from '@/lib/storeConfigShared';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();

  // Form State
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [addressLine, setAddressLine] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('Erode');
  const [state, setState] = useState('Tamil Nadu');
  const [pincode, setPincode] = useState('638001');

  // Delivery & Payment
  const [deliveryMethod, setDeliveryMethod] = useState<'STANDARD' | 'ERODE_SAMEDAY' | 'STORE_PICKUP'>('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD' | 'STORE_PICKUP'>('RAZORPAY');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Delivery/payment options and fees come from Admin → Settings.
  const storeSettings = useStoreSettings();
  const isErode = isErodePincode(pincode);
  const sameDayAvailable = isErode && storeSettings.erodeSameDayEnabled;

  useEffect(() => {
    setDeliveryMethod((current) => {
      if (current === 'STORE_PICKUP' && storeSettings.storePickupEnabled) return current;
      return sameDayAvailable ? 'ERODE_SAMEDAY' : 'STANDARD';
    });
  }, [pincode, sameDayAvailable, storeSettings.storePickupEnabled]);

  // Coupon applied on the cart page: re-validate against the current subtotal.
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  useEffect(() => {
    let code: string | null = null;
    try { code = sessionStorage.getItem('dhigaa_coupon'); } catch {}
    if (!code || subtotal <= 0) { setCoupon(null); return; }
    let cancelled = false;
    fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, cartAmount: subtotal }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (cancelled) return;
        if (ok && d.valid) setCoupon({ code: d.code, discount: d.discount });
        else {
          setCoupon(null);
          try { sessionStorage.removeItem('dhigaa_coupon'); } catch {}
        }
      })
      .catch(() => !cancelled && setCoupon(null));
    return () => { cancelled = true; };
  }, [subtotal]);

  // Keep the payment choice valid when delivery changes or COD is switched off.
  useEffect(() => {
    if (paymentMethod === 'STORE_PICKUP' && deliveryMethod !== 'STORE_PICKUP') setPaymentMethod('RAZORPAY');
    if (paymentMethod === 'COD' && !storeSettings.codEnabled) setPaymentMethod('RAZORPAY');
  }, [deliveryMethod, paymentMethod, storeSettings.codEnabled]);

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-espresso dark:text-cream">Your Bag is Empty</h2>
        <button
          onClick={() => router.push('/shop')}
          className="px-6 py-2.5 rounded-full bg-secondary text-[#1B1512] font-semibold text-xs"
        >
          Return to Catalogue
        </button>
      </div>
    );
  }

  const shippingFor = (method: typeof deliveryMethod) => calculateShipping(storeSettings, subtotal, method);
  const shippingCost = shippingFor(deliveryMethod);
  const codFee = paymentMethod === 'COD' ? storeSettings.codFee : 0;
  const discount = coupon?.discount ?? 0;
  const taxableAmount = Math.max(0, subtotal - discount);
  const taxGst = Math.round(taxableAmount * 0.05); // same rule as the create-order API
  const grandTotal = taxableAmount + taxGst + shippingCost + codFee;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsProcessing(true);

    try {
      // 1. Create order on server
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          address: {
            name: customerName,
            phone: customerPhone,
            addressLine,
            locality,
            city,
            state,
            pincode,
          },
          items,
          paymentMethod,
          deliveryMethod,
          couponCode: coupon?.code,
        }),
      });

      const orderData = await res.json();
      if (!res.ok) {
        throw new Error(orderData.error || 'Failed to initialize order');
      }

      // 2. Handle Razorpay Checkout
      if (paymentMethod === 'RAZORPAY') {
        const verify = async (payload: {
          razorpayOrderId: string;
          razorpayPaymentId: string;
          razorpaySignature?: string;
        }) => {
          const verifyRes = await fetch('/api/checkout/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: orderData.orderId, ...payload }),
          });
          const verifyData = await verifyRes.json().catch(() => ({}));
          if (!verifyRes.ok) {
            setErrorMessage(
              verifyData.error ||
                `We could not confirm your payment. If money was deducted, please contact us with order ${orderData.orderNumber}.`
            );
            setIsProcessing(false);
            return;
          }
          clearCart();
          router.push(`/order-success/${orderData.orderId}`);
        };

        // Local development without Razorpay keys: the server issued a simulated
        // payment id, which it only accepts outside production.
        if (String(orderData.razorpayOrderId).startsWith('sim_')) {
          await verify({
            razorpayOrderId: orderData.razorpayOrderId,
            razorpayPaymentId: `sim_pay_${Date.now()}`,
          });
          return;
        }

        const RazorpayCheckout = (window as any).Razorpay;
        if (typeof RazorpayCheckout === 'undefined') {
          throw new Error('The payment window could not load. Please check your connection and try again.');
        }

        const options = {
          key: orderData.razorpayKeyId,
          amount: Math.round(orderData.totalAmount * 100),
          currency: 'INR',
          name: 'Dhigaa Fashions',
          description: `Order ${orderData.orderNumber}`,
          image: '/assets/logo.png',
          order_id: orderData.razorpayOrderId,
          handler: (response: any) =>
            verify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          modal: {
            ondismiss: () => {
              setErrorMessage(
                `Payment was cancelled. Your order ${orderData.orderNumber} is saved; you can try again.`
              );
              setIsProcessing(false);
            },
          },
          prefill: {
            name: customerName,
            email: customerEmail,
            contact: customerPhone,
          },
          theme: {
            color: '#B8924A',
          },
        };

        const rzp = new RazorpayCheckout(options);
        rzp.open();
      } else {
        // COD or Store Pickup
        clearCart();
        router.push(`/order-success/${orderData.orderId}`);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment processing failed');
      setIsProcessing(false);
    }
  };

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-widest text-secondary font-bold">
            Fast & Insured Express Checkout
          </span>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-espresso dark:text-cream mt-1">
            Complete Your Atelier Order
          </h1>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-red-950/60 border border-red-500/50 text-xs text-red-200">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Contact Information */}
            <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-4">
              <h2 className="font-serif text-lg font-bold text-espresso dark:text-cream">
                1. Patron Contact Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-primary dark:text-blush font-semibold block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Priya Ramachandran"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none focus:border-secondary"
                  />
                </div>

                <div>
                  <label className="text-primary dark:text-blush font-semibold block mb-1">WhatsApp / Phone</label>
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none focus:border-secondary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-primary dark:text-blush font-semibold block mb-1">Email (For Invoices)</label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-4">
              <h2 className="font-serif text-lg font-bold text-espresso dark:text-cream">
                2. Delivery Destination
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="text-primary dark:text-blush font-semibold block mb-1">Street Address</label>
                  <input
                    type="text"
                    required
                    autoComplete="address-line1"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="House / Flat No., Apartment, Street"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none focus:border-secondary"
                  />
                </div>

                <div>
                  <label className="text-primary dark:text-blush font-semibold block mb-1">Locality / Landmark</label>
                  <input
                    type="text"
                    autoComplete="address-line2"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="Near Perundurai Road"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none focus:border-secondary"
                  />
                </div>

                <div>
                  <label className="text-primary dark:text-blush font-semibold block mb-1">6-Digit PIN Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    autoComplete="postal-code"
                    inputMode="numeric"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="638001"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream font-mono focus:outline-none focus:border-secondary"
                  />
                </div>

                <div>
                  <label className="text-primary dark:text-blush font-semibold block mb-1">City</label>
                  <input
                    type="text"
                    required
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-primary dark:text-blush font-semibold block mb-1">State</label>
                  <input
                    type="text"
                    required
                    autoComplete="address-level1"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 3. Delivery Method */}
            <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-3">
              <h2 className="font-serif text-lg font-bold text-espresso dark:text-cream">
                3. Delivery Method
              </h2>

              <div className="space-y-2">
                {sameDayAvailable && (
                  <label className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${deliveryMethod === 'ERODE_SAMEDAY' ? 'bg-secondary/20 border-secondary' : 'border-gray-200 dark:border-gray-800'
                    }`}>
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="delivery"
                        checked={deliveryMethod === 'ERODE_SAMEDAY'}
                        onChange={() => setDeliveryMethod('ERODE_SAMEDAY')}
                        className="accent-secondary"
                      />
                      <div>
                        <div className="font-semibold text-xs text-espresso dark:text-cream flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-secondary" />
                          <span>Erode Express Same-Day / Next-Day Delivery</span>
                        </div>
                        <div className="text-[11px] text-primary dark:text-blush/80">
                          Hand-delivered by Dhigaa Concierge in signature fragrance packaging
                        </div>
                      </div>
                    </div>
                    {shippingFor('ERODE_SAMEDAY') === 0 ? (
                      <span className="text-xs font-bold text-emerald-600">FREE</span>
                    ) : (
                      <span className="text-xs font-bold text-espresso dark:text-cream">{formatINR(shippingFor('ERODE_SAMEDAY'))}</span>
                    )}
                  </label>
                )}

                <label className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${deliveryMethod === 'STANDARD' ? 'bg-secondary/20 border-secondary' : 'border-gray-200 dark:border-gray-800'
                  }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === 'STANDARD'}
                      onChange={() => setDeliveryMethod('STANDARD')}
                      className="accent-secondary"
                    />
                    <div>
                      <div className="font-semibold text-xs text-espresso dark:text-cream">
                        Insured Express Air Courier (All India)
                      </div>
                      <div className="text-[11px] text-primary dark:text-blush/80">
                        Dispatched via Bluedart / DTDC with live tracking (3-5 days)
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-espresso dark:text-cream">
                    {shippingFor('STANDARD') === 0 ? 'FREE' : formatINR(shippingFor('STANDARD'))}
                  </span>
                </label>

                {storeSettings.storePickupEnabled && (
                <label className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${deliveryMethod === 'STORE_PICKUP' ? 'bg-secondary/20 border-secondary' : 'border-gray-200 dark:border-gray-800'
                  }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === 'STORE_PICKUP'}
                      onChange={() => setDeliveryMethod('STORE_PICKUP')}
                      className="accent-secondary"
                    />
                    <div>
                      <div className="font-semibold text-xs text-espresso dark:text-cream">
                        Store Pickup at Erode Atelier
                      </div>
                      <div className="text-[11px] text-primary dark:text-blush/80">
                        {storeSettings.address} &bull; Ready within 2 hours
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600">FREE</span>
                </label>
                )}
              </div>
            </div>

            {/* 4. Payment Method */}
            <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-3">
              <h2 className="font-serif text-lg font-bold text-espresso dark:text-cream">
                4. Select Payment Method
              </h2>

              <div className="space-y-2">
                <label className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${paymentMethod === 'RAZORPAY' ? 'bg-secondary/20 border-secondary' : 'border-gray-200 dark:border-gray-800'
                  }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'RAZORPAY'}
                      onChange={() => setPaymentMethod('RAZORPAY')}
                      className="accent-secondary"
                    />
                    <div>
                      <div className="font-semibold text-xs text-espresso dark:text-cream flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-secondary" />
                        <span>Razorpay Online Payment (Instant Confirmation)</span>
                      </div>
                      <div className="text-[11px] text-primary dark:text-blush/80">
                        UPI (GPay, PhonePe, Paytm), Debit/Credit Cards, Netbanking & EMI
                      </div>
                    </div>
                  </div>
                </label>

                {storeSettings.codEnabled && (
                <label className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${paymentMethod === 'COD' ? 'bg-secondary/20 border-secondary' : 'border-gray-200 dark:border-gray-800'
                  }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'COD'}
                      onChange={() => setPaymentMethod('COD')}
                      className="accent-secondary"
                    />
                    <div>
                      <div className="font-semibold text-xs text-espresso dark:text-cream">
                        Cash on Delivery (COD)
                      </div>
                      <div className="text-[11px] text-primary dark:text-blush/80">
                        Pay cash to the courier representative upon delivery
                        {storeSettings.codFee > 0 && <> (+{formatINR(storeSettings.codFee)} handling fee)</>}
                      </div>
                    </div>
                  </div>
                </label>
                )}

                {deliveryMethod === 'STORE_PICKUP' && (
                  <label className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${paymentMethod === 'STORE_PICKUP' ? 'bg-secondary/20 border-secondary' : 'border-gray-200 dark:border-gray-800'
                    }`}>
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'STORE_PICKUP'}
                        onChange={() => setPaymentMethod('STORE_PICKUP')}
                        className="accent-secondary"
                      />
                      <div>
                        <div className="font-semibold text-xs text-espresso dark:text-cream">
                          Pay at Store (Erode Atelier)
                        </div>
                        <div className="text-[11px] text-primary dark:text-blush/80">
                          Pay by cash, card or UPI during pickup at {storeSettings.address}
                        </div>
                      </div>
                    </div>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Right Summary & Confirm (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-3xl glass-card border border-secondary/30 space-y-4 sticky top-28">
              <h3 className="font-serif text-lg font-bold text-espresso dark:text-cream">
                Order Summary ({items.length} items)
              </h3>

              {/* Items List */}
              <div className="divide-y divide-secondary/15 max-h-60 overflow-y-auto space-y-2 pr-1">
                {items.map((i) => (
                  <div key={i.id} className="pt-2 flex items-center gap-3">
                    <div className="relative w-12 h-14 rounded-lg overflow-hidden shrink-0 border border-secondary/20 bg-cream">
                      <Image src={i.imageUrl} alt={i.name} fill className="object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <div className="font-semibold text-espresso dark:text-cream truncate">
                        {i.name}
                      </div>
                      <div className="text-[10px] text-primary dark:text-blush">
                        Qty: {i.quantity} &bull; {i.variantTitle || 'Standard'}
                      </div>
                    </div>
                    <div className="text-xs font-bold text-espresso dark:text-cream">
                      {formatINR(i.price * i.quantity)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 pt-3 border-t border-secondary/20 text-xs">
                <div className="flex justify-between text-primary dark:text-blush">
                  <span>Subtotal</span>
                  <span className="font-semibold text-espresso dark:text-cream">{formatINR(subtotal)}</span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Coupon {coupon?.code}</span>
                    <span>-{formatINR(discount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-primary dark:text-blush">
                  <span>GST (5%)</span>
                  <span className="font-semibold text-espresso dark:text-cream">{formatINR(taxGst)}</span>
                </div>

                <div className="flex justify-between text-primary dark:text-blush">
                  <span>Delivery ({deliveryMethod})</span>
                  <span>{shippingCost === 0 ? <span className="text-emerald-600 font-semibold">FREE</span> : formatINR(shippingCost)}</span>
                </div>

                {codFee > 0 && (
                  <div className="flex justify-between text-primary dark:text-blush">
                    <span>COD Handling Fee</span>
                    <span>{formatINR(codFee)}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-secondary/20 flex justify-between items-baseline text-sm">
                  <span className="font-bold text-espresso dark:text-cream">Grand Total</span>
                  <span className="font-serif font-bold text-2xl text-espresso dark:text-cream">
                    {formatINR(grandTotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-secondary to-[#997334] text-[#140D0B] font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-all shadow-gold-glow active:scale-95 disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                <span>{isProcessing ? 'Securing Transaction...' : `Confirm & Pay ${formatINR(grandTotal)}`}</span>
              </button>

              <div className="pt-1 text-center">
                <p className="text-[10px] text-primary dark:text-blush/70">
                  By confirming, you agree to Dhigaa Fashions terms & conditions and 7-day exchange policy.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}

