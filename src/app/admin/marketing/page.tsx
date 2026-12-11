'use client';

import React, { useEffect, useState } from 'react';
import {
  Tag,
  Plus,
  Trash2,
  Send,
  ShoppingCart,
  Check,
  AlertCircle,
  Edit,
  Loader2,
  Power,
  RefreshCw,
  X,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { todayInIndia } from '@/lib/dates';
import { whatsappLink } from '@/lib/whatsapp';

type Status = { kind: 'success' | 'error'; text: string } | null;

interface Coupon {
  id: string;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  value: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  expiresAt: string | null;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
}

interface AbandonedCart {
  id: string;
  customerName: string;
  email: string;
  phone: string | null;
  items: { name: string; option: string | null; quantity: number; unitPrice: number }[];
  quantity: number;
  total: number;
  lastActivity: string;
}

interface CouponForm {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  value: string;
  minOrderAmount: string;
  maxDiscount: string;
  expiresAt: string;
  usageLimit: string;
}

const EMPTY_FORM: CouponForm = {
  code: '',
  discountType: 'PERCENTAGE',
  value: '',
  minOrderAmount: '3000',
  maxDiscount: '',
  expiresAt: '',
  usageLimit: '1000',
};

/** Expiry instant → the YYYY-MM-DD date it falls on in India. */
const expiryDate = (iso: string) => todayInIndia(new Date(iso));

function couponState(c: Coupon): { text: string; style: string; usable: boolean } {
  if (!c.isActive) return { text: 'Inactive', style: 'bg-gray-800 text-gray-400 border-gray-600', usable: false };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) {
    return { text: 'Expired', style: 'bg-red-950/60 text-red-300 border-red-500/40', usable: false };
  }
  if (c.usedCount >= c.usageLimit) {
    return { text: 'Used up', style: 'bg-amber-950/60 text-amber-400 border-amber-500/40', usable: false };
  }
  return { text: 'Active', style: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40', usable: true };
}

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} days ago`;
}

const inputClass =
  'w-full px-3 py-1.5 rounded-lg bg-[#1E1714] border border-[#B8924A]/30 text-xs text-white focus:outline-none focus:border-[#B8924A]';
const fieldLabel = 'block text-[10px] font-semibold text-[#E8D5C8]/70 mb-1';

export default function AdminMarketingPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [carts, setCarts] = useState<AbandonedCart[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(true);
  const [loadingCarts, setLoadingCarts] = useState(true);
  const [form, setForm] = useState<CouponForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [status, setStatus] = useState<Status>(null);

  const flash = (kind: 'success' | 'error', text: string) => {
    setStatus({ kind, text });
    setTimeout(() => setStatus((s) => (s?.text === text ? null : s)), 4000);
  };

  const fetchCoupons = async () => {
    try {
      setLoadingCoupons(true);
      const res = await fetch('/api/admin/coupons', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not load coupons');
      setCoupons(data.coupons || []);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setLoadingCoupons(false);
    }
  };

  const fetchCarts = async () => {
    try {
      setLoadingCarts(true);
      const res = await fetch('/api/admin/abandoned-carts', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not load abandoned bags');
      setCarts(data.carts || []);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setLoadingCarts(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
    fetchCarts();
  }, []);

  const set = (key: keyof CouponForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const startEdit = (c: Coupon) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      discountType: c.discountType,
      value: String(c.value),
      minOrderAmount: String(c.minOrderAmount),
      maxDiscount: c.maxDiscount === null ? '' : String(c.maxDiscount),
      expiresAt: c.expiresAt ? expiryDate(c.expiresAt) : '',
      usageLimit: String(c.usageLimit),
    });
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        value: form.value,
        minOrderAmount: form.minOrderAmount || 0,
        maxDiscount: form.discountType === 'PERCENTAGE' ? form.maxDiscount || null : null,
        expiresAt: form.expiresAt || null,
        usageLimit: form.usageLimit || 1000,
      };
      const res = await fetch(editingId ? `/api/admin/coupons/${editingId}` : '/api/admin/coupons', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save the coupon');
      setCoupons((prev) =>
        editingId ? prev.map((c) => (c.id === editingId ? data.coupon : c)) : [data.coupon, ...prev]
      );
      flash('success', editingId ? `Coupon ${data.coupon.code} saved` : `Coupon ${data.coupon.code} created`);
      resetForm();
    } catch (err: any) {
      flash('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: Coupon) => {
    setBusyId(c.id);
    try {
      const res = await fetch(`/api/admin/coupons/${c.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update the coupon');
      setCoupons((prev) => prev.map((x) => (x.id === c.id ? data.coupon : x)));
      flash('success', `${c.code} ${data.coupon.isActive ? 'activated' : 'deactivated'}`);
    } catch (err: any) {
      flash('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const deleteCoupon = async (c: Coupon) => {
    const usedNote = c.usedCount > 0 ? `\n\nIt has been redeemed ${c.usedCount} time(s); past orders keep the code.` : '';
    if (!confirm(`Delete coupon ${c.code} permanently?${usedNote}\n\nTip: deactivate it instead to keep its history.`)) return;
    setBusyId(c.id);
    try {
      const res = await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not delete the coupon');
      setCoupons((prev) => prev.filter((x) => x.id !== c.id));
      if (editingId === c.id) resetForm();
      flash('success', `Coupon ${c.code} deleted`);
    } catch (err: any) {
      flash('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const usableCoupons = coupons.filter((c) => couponState(c).usable);
  const recoveryCoupon = usableCoupons.find((c) => c.code === recoveryCode) ?? null;

  const recoveryMessage = (cart: AbandonedCart) => {
    const first = cart.items[0]?.name ?? 'your selections';
    const more = cart.items.length > 1 ? ` and ${cart.items.length - 1} more` : '';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    let text = `Vanakkam ${cart.customerName}! You left ${first}${more} (${formatINR(cart.total)}) in your Dhigaa shopping bag.`;
    if (recoveryCoupon) {
      const offer =
        recoveryCoupon.discountType === 'PERCENTAGE'
          ? `${recoveryCoupon.value}% off`
          : `${formatINR(recoveryCoupon.value)} off`;
      text += ` Use code *${recoveryCoupon.code}* for ${offer}`;
      if (recoveryCoupon.minOrderAmount > 0) text += ` on orders above ${formatINR(recoveryCoupon.minOrderAmount)}`;
      text += '.';
    }
    if (origin) text += ` ${origin}/cart`;
    return text;
  };

  const activeCount = usableCoupons.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
          <Tag className="w-5 h-5 text-[#B8924A]" />
          <span>Marketing & Campaign Management</span>
        </h2>
        <p className="text-xs text-[#E8D5C8]/80 mt-1">
          Create promotional voucher codes, festival discounts and recover abandoned shopping bags.
        </p>
      </div>

      {status && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
            status.kind === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
              : 'bg-red-950/60 border-red-500/50 text-red-200'
          }`}
        >
          {status.kind === 'success' ? (
            <Check className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      {/* Two columns: Coupons on left, Abandoned Carts on right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Coupons */}
        <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-4">
          <h3 className="font-serif text-base font-bold text-white flex items-center justify-between">
            <span>Privilege Coupons</span>
            <span className="text-xs text-[#B8924A]">
              {activeCount} Active{coupons.length !== activeCount && ` of ${coupons.length}`}
            </span>
          </h3>

          <form
            onSubmit={handleSaveCoupon}
            className="p-3 rounded-xl bg-[#140D0B] border border-[#B8924A]/20 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                {editingId ? `Editing ${coupons.find((c) => c.id === editingId)?.code ?? 'coupon'}` : 'New coupon'}
              </span>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex items-center gap-1 text-[11px] text-[#E8D5C8]/70 hover:text-white"
                >
                  <X className="w-3 h-3" />
                  <span>Cancel edit</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <label className="col-span-2 sm:col-span-1">
                <span className={fieldLabel}>Code</span>
                <input
                  type="text"
                  required
                  maxLength={30}
                  pattern="[A-Za-z0-9_\-]{3,30}"
                  title="3–30 letters, numbers, - or _"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase().replace(/\s+/g, '') }))}
                  placeholder="e.g. PONGAL20"
                  className={`${inputClass} uppercase font-mono`}
                />
              </label>
              <label>
                <span className={fieldLabel}>Type</span>
                <select value={form.discountType} onChange={set('discountType')} className={inputClass}>
                  <option value="PERCENTAGE">% off</option>
                  <option value="FIXED">₹ flat off</option>
                </select>
              </label>
              <label>
                <span className={fieldLabel}>{form.discountType === 'PERCENTAGE' ? 'Percent off' : 'Amount off (₹)'}</span>
                <input
                  type="number"
                  required
                  min={0.01}
                  max={form.discountType === 'PERCENTAGE' ? 100 : undefined}
                  step="any"
                  value={form.value}
                  onChange={set('value')}
                  placeholder={form.discountType === 'PERCENTAGE' ? '10' : '500'}
                  className={inputClass}
                />
              </label>
              <label>
                <span className={fieldLabel}>Min. order (₹)</span>
                <input type="number" min={0} step="any" value={form.minOrderAmount} onChange={set('minOrderAmount')} className={inputClass} />
              </label>
              <label>
                <span className={fieldLabel}>Max. discount (₹)</span>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={form.discountType === 'PERCENTAGE' ? form.maxDiscount : ''}
                  onChange={set('maxDiscount')}
                  disabled={form.discountType !== 'PERCENTAGE'}
                  placeholder={form.discountType === 'PERCENTAGE' ? 'No cap' : 'n/a'}
                  className={`${inputClass} disabled:opacity-40`}
                />
              </label>
              <label>
                <span className={fieldLabel}>Usage limit</span>
                <input type="number" required min={1} step={1} value={form.usageLimit} onChange={set('usageLimit')} className={inputClass} />
              </label>
              <label className="col-span-2 sm:col-span-2">
                <span className={fieldLabel}>Expires on (optional)</span>
                <input
                  type="date"
                  min={editingId ? undefined : todayInIndia()}
                  value={form.expiresAt}
                  onChange={set('expiresAt')}
                  className={inputClass}
                />
              </label>
              <div className="col-span-2 sm:col-span-1 flex items-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#B8924A] text-[#1B1512] font-bold text-xs hover:bg-[#997334] transition-colors disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : editingId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{editingId ? 'Save Coupon' : 'Add Coupon'}</span>
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-2">
            {loadingCoupons && coupons.length === 0 && (
              <div className="p-6 flex items-center justify-center gap-2 text-xs text-[#E8D5C8]/70">
                <Loader2 className="w-4 h-4 animate-spin text-[#B8924A]" />
                <span>Loading coupons...</span>
              </div>
            )}
            {!loadingCoupons && coupons.length === 0 && (
              <div className="p-6 rounded-xl border border-dashed border-[#B8924A]/30 text-center text-xs text-[#E8D5C8]/70">
                No coupons yet. Create your first code above.
              </div>
            )}
            {coupons.map((c) => {
              const state = couponState(c);
              const busy = busyId === c.id;
              return (
                <div
                  key={c.id}
                  className={`p-3 rounded-xl bg-[#140D0B] border flex items-center justify-between gap-3 ${
                    editingId === c.id ? 'border-[#B8924A]' : 'border-[#B8924A]/20'
                  } ${state.usable ? '' : 'opacity-75'}`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs text-white bg-[#B8924A]/20 px-2 py-0.5 rounded border border-[#B8924A]/40">
                        {c.code}
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${state.style}`}>{state.text}</span>
                    </div>
                    <div className="text-[11px] text-[#E8D5C8]/70 mt-1">
                      {c.discountType === 'PERCENTAGE' ? `${c.value}% discount` : `${formatINR(c.value)} flat off`}
                      {c.discountType === 'PERCENTAGE' && c.maxDiscount ? ` (max ${formatINR(c.maxDiscount)})` : ''}
                      {c.minOrderAmount > 0 ? ` on orders ≥ ${formatINR(c.minOrderAmount)}` : ' on any order'}
                    </div>
                    <div className="text-[10px] text-[#E8D5C8]/50 mt-0.5">
                      {c.expiresAt ? `Expires ${expiryDate(c.expiresAt)}` : 'No expiry'}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <div className="text-[10px] text-[#E8D5C8]/60">
                      {c.usedCount} / {c.usageLimit} redemptions
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(c)}
                        disabled={busy}
                        title="Edit"
                        className="p-1.5 rounded-lg text-[#E8D5C8]/80 hover:text-white hover:bg-[#2B211C] disabled:opacity-50"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => toggleActive(c)}
                        disabled={busy}
                        title={c.isActive ? 'Deactivate' : 'Activate'}
                        className={`p-1.5 rounded-lg hover:bg-[#2B211C] disabled:opacity-50 ${
                          c.isActive ? 'text-emerald-400' : 'text-gray-500'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteCoupon(c)}
                        disabled={busy}
                        title="Delete"
                        className="p-1.5 rounded-lg text-red-400/80 hover:text-red-300 hover:bg-red-950/40 disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Abandoned Cart Recovery */}
        <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-4">
          <h3 className="font-serif text-base font-bold text-white flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#B8924A]" />
              <span>Abandoned Bag Recovery</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="text-xs text-amber-400">{carts.length} Pending</span>
              <button
                onClick={fetchCarts}
                disabled={loadingCarts}
                title="Refresh"
                className="p-1 rounded text-[#E8D5C8]/70 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingCarts ? 'animate-spin' : ''}`} />
              </button>
            </span>
          </h3>

          <label className="flex flex-wrap items-center gap-2 text-[11px] text-[#E8D5C8]/80">
            <span>Offer a code in the message:</span>
            <select
              value={recoveryCoupon ? recoveryCode : ''}
              onChange={(e) => setRecoveryCode(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[#140D0B] border border-[#B8924A]/30 text-xs text-white focus:outline-none"
            >
              <option value="">No coupon</option>
              {usableCoupons.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} ({c.discountType === 'PERCENTAGE' ? `${c.value}%` : formatINR(c.value)} off)
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-3">
            {loadingCarts && carts.length === 0 && (
              <div className="p-6 flex items-center justify-center gap-2 text-xs text-[#E8D5C8]/70">
                <Loader2 className="w-4 h-4 animate-spin text-[#B8924A]" />
                <span>Looking for abandoned bags...</span>
              </div>
            )}
            {!loadingCarts && carts.length === 0 && (
              <div className="p-6 rounded-xl border border-dashed border-[#B8924A]/30 text-center text-xs text-[#E8D5C8]/70">
                No abandoned bags right now. Signed-in customers&apos; bags left untouched for over an hour will
                appear here.
              </div>
            )}
            {carts.map((cart) => {
              const href = whatsappLink(cart.phone, recoveryMessage(cart));
              const itemsText = cart.items
                .map((i) => `${i.quantity > 1 ? `${i.quantity} × ` : ''}${i.name}${i.option ? ` (${i.option})` : ''}`)
                .join(', ');
              return (
                <div key={cart.id} className="p-3.5 rounded-xl bg-[#140D0B] border border-[#B8924A]/20 space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-white">{cart.customerName}</h4>
                      <span className="text-[10px] text-[#B8924A]">
                        {cart.phone ?? 'No phone number'} &bull; {cart.email}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-white">{formatINR(cart.total)}</span>
                      <div className="text-[10px] text-[#E8D5C8]/50">
                        {cart.quantity} item{cart.quantity === 1 ? '' : 's'}
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] text-gray-400 line-clamp-2" title={itemsText}>
                    {itemsText}
                  </div>
                  <div className="flex justify-between items-center gap-2 pt-1 border-t border-gray-800">
                    <span className="text-[10px] text-[#E8D5C8]/50">Last active {timeAgo(cart.lastActivity)}</span>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#25D366]/20 text-[#25D366] text-xs font-semibold hover:bg-[#25D366]/30 transition-colors"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send WhatsApp Recovery</span>
                      </a>
                    ) : (
                      <span className="flex flex-col items-end">
                        <button
                          disabled
                          className="flex items-center gap-1.5 px-3 py-1 rounded bg-gray-800 text-gray-500 text-xs font-semibold cursor-not-allowed"
                        >
                          <Send className="w-3 h-3" />
                          <span>Send WhatsApp Recovery</span>
                        </button>
                        <span className="text-[10px] text-[#E8D5C8]/50 mt-0.5">
                          No phone on file &mdash; email {cart.email} instead
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
