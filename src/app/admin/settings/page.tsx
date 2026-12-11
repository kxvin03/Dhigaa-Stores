'use client';

import React, { useEffect, useState } from 'react';
import { Settings, ShieldCheck, Save, Download, Loader2 } from 'lucide-react';
import { useAdminStoreConfig } from '@/hooks/useAdminStoreConfig';
import { AdminLoading, AdminStatusBanner } from '@/components/admin/AdminStatus';

interface FormState {
  storeName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  gstin: string;
  freeShippingThreshold: string;
  shippingFee: string;
  codEnabled: boolean;
  codFee: string;
  erodeSameDayEnabled: boolean;
  storePickupEnabled: boolean;
  assistantEnabled: boolean;
  assistantGreeting: string;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#140D0B] border border-[#B8924A]/30 text-white focus:outline-none focus:border-[#B8924A]';
const labelCls = 'text-[#E8D5C8] font-semibold block mb-1';

export default function AdminSettingsPage() {
  const { config, loadError, saving, status, save } = useAdminStoreConfig();
  const [form, setForm] = useState<FormState | null>(null);

  useEffect(() => {
    if (!config) return;
    const s = config.settings;
    setForm({
      storeName: s.storeName,
      phone: s.phone,
      whatsapp: s.whatsapp,
      email: s.email,
      address: s.address,
      gstin: s.gstin,
      freeShippingThreshold: String(s.freeShippingThreshold),
      shippingFee: String(s.shippingFee),
      codEnabled: s.codEnabled,
      codFee: String(s.codFee),
      erodeSameDayEnabled: s.erodeSameDayEnabled,
      storePickupEnabled: s.storePickupEnabled,
      assistantEnabled: s.assistantEnabled !== false,
      assistantGreeting: s.assistantGreeting ?? '',
    });
  }, [config]);

  if (!config || !form) {
    return (
      <div className="space-y-6">
        <PageHeader />
        <AdminLoading error={loadError} />
      </div>
    );
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => (f ? { ...f, [key]: value } : f));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await save({ settings: form as any }, 'Store settings saved — the storefront now shows these details.');
  };

  const handleExportAllData = () => {
    const blob = new Blob(
      [JSON.stringify({ settings: config.settings, theme: config.theme, exportedAt: new Date().toISOString() }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dhigaa_fashions_settings_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const { razorpay } = config;

  return (
    <div className="space-y-6">
      <PageHeader onExport={handleExportAllData} />

      <AdminStatusBanner status={status} />

      <form onSubmit={handleSave} className="space-y-6">
        {/* Boutique Profile */}
        <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-4">
          <div>
            <h3 className="font-serif text-base font-bold text-white">Flagship Boutique Profile</h3>
            <p className="text-[11px] text-[#E8D5C8]/60 mt-0.5">
              Shown in the store header, footer, contact &amp; visit pages, checkout, invoices and WhatsApp buttons.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className={labelCls}>Boutique Name</label>
              <input required value={form.storeName} onChange={(e) => set('storeName', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Official GSTIN</label>
              <input
                value={form.gstin}
                onChange={(e) => set('gstin', e.target.value.toUpperCase())}
                maxLength={15}
                placeholder="15 characters"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Phone &amp; Mobile</label>
              <input required value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 9092806555" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>WhatsApp Business Number</label>
              <input
                required
                value={form.whatsapp}
                onChange={(e) => set('whatsapp', e.target.value)}
                placeholder="919092806555 (country code + number)"
                className={inputCls}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Email Address</label>
              <input required type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls} />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Flagship Physical Address</label>
              <input required value={form.address} onChange={(e) => set('address', e.target.value)} className={inputCls} />
            </div>
          </div>
        </div>

        {/* Shipping & Delivery Rules */}
        <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-4">
          <div>
            <h3 className="font-serif text-base font-bold text-white">Shipping, Delivery &amp; Payment Rules</h3>
            <p className="text-[11px] text-[#E8D5C8]/60 mt-0.5">Applied to the cart, checkout and every new order.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className={labelCls}>Free Shipping From (₹)</label>
              <input
                type="number"
                min="0"
                required
                value={form.freeShippingThreshold}
                onChange={(e) => set('freeShippingThreshold', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Shipping Fee Below That (₹)</label>
              <input type="number" min="0" required value={form.shippingFee} onChange={(e) => set('shippingFee', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>COD Handling Fee (₹)</label>
              <input
                type="number"
                min="0"
                required
                value={form.codFee}
                onChange={(e) => set('codFee', e.target.value)}
                disabled={!form.codEnabled}
                className={`${inputCls} disabled:opacity-40`}
              />
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {(
              [
                ['erodeSameDayEnabled', 'Enable Same-Day Delivery in Erode (638001 – 638115)'],
                ['codEnabled', 'Enable Cash on Delivery (COD) across India'],
                ['storePickupEnabled', 'Enable Store Pickup (and Pay at Store) at the Erode atelier'],
                ['assistantEnabled', 'Show the Dhigaa AI shopping assistant on the storefront'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer text-[#E8D5C8]">
                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={(e) => set(key, e.target.checked)}
                  className="rounded border-gray-700 accent-[#B8924A]"
                />
                <span className="font-semibold">{label}</span>
              </label>
            ))}
          </div>

          <div className="text-xs">
            <label className={labelCls}>Dhigaa AI greeting bubble (leave empty to hide)</label>
            <input
              type="text"
              maxLength={140}
              value={form.assistantGreeting}
              onChange={(e) => set('assistantGreeting', e.target.value)}
              disabled={!form.assistantEnabled}
              className={`${inputCls} disabled:opacity-40`}
            />
            <p className="mt-1 text-[#E8D5C8]/60">
              Shown beside the assistant button once per visit. The assistant uses Claude when ANTHROPIC_API_KEY is set on
              the server, and its built-in engine otherwise.
            </p>
          </div>
        </div>

        {/* Razorpay status (read-only: keys live in environment variables) */}
        <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#B8924A]" />
              <span>Razorpay Online Payment Gateway</span>
            </h3>
            <span
              className={`text-xs px-2.5 py-0.5 rounded font-bold border ${
                !razorpay.configured
                  ? 'bg-red-950/60 text-red-400 border-red-500/40'
                  : razorpay.mode === 'LIVE'
                  ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40'
                  : 'bg-amber-950/60 text-amber-400 border-amber-500/40'
              }`}
            >
              {!razorpay.configured ? 'Not configured' : razorpay.mode === 'LIVE' ? 'Live Production' : 'Test Mode'}
            </span>
          </div>
          <div className="text-xs text-[#E8D5C8]/80 space-y-1.5">
            {razorpay.keyIdHint && (
              <p>
                Key ID in use: <span className="font-mono text-white">{razorpay.keyIdHint}</span>
              </p>
            )}
            <p>
              For security, the Razorpay key ID and secret are not editable here. They are read from the server&apos;s
              environment variables (<span className="font-mono">RAZORPAY_KEY_ID</span>,{' '}
              <span className="font-mono">RAZORPAY_KEY_SECRET</span>, <span className="font-mono">NEXT_PUBLIC_RAZORPAY_KEY_ID</span>).
              To switch to live keys, update them in your hosting dashboard (e.g. Vercel → Settings → Environment
              Variables) and redeploy.
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#B8924A] text-[#1B1512] font-bold text-xs hover:bg-[#997334] transition-colors shadow-gold-glow disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save All Atelier Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
}

function PageHeader({ onExport }: { onExport?: () => void }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#B8924A]" />
          <span>Atelier Operational &amp; Gateway Settings</span>
        </h2>
        <p className="text-xs text-[#E8D5C8]/80 mt-1">
          Store contact details, delivery &amp; payment rules. Changes go live on the storefront as soon as you save.
        </p>
      </div>

      {onExport && (
        <button
          type="button"
          onClick={onExport}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2B211C] border border-[#B8924A]/40 text-xs font-semibold text-[#E8D5C8] hover:bg-[#3C2F28] transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-[#B8924A]" />
          <span>Export Settings Backup</span>
        </button>
      )}
    </div>
  );
}
