'use client';

import React, { useEffect, useState } from 'react';
import { Palette, Sparkles, Check, RotateCcw, Eye, Loader2 } from 'lucide-react';
import { useAdminStoreConfig } from '@/hooks/useAdminStoreConfig';
import { AdminLoading, AdminStatusBanner } from '@/components/admin/AdminStatus';
import { DEFAULT_THEME, HEADING_FONTS, type StoreTheme } from '@/lib/storeConfigShared';

const COLOR_FIELDS: { key: 'primary' | 'secondary' | 'cream' | 'espresso' | 'blush'; label: string; hint: string }[] = [
  { key: 'primary', label: 'Primary (taupe brown)', hint: 'Body text and muted headings' },
  { key: 'secondary', label: 'Accent (antique gold)', hint: 'Buttons, icons, borders, prices' },
  { key: 'cream', label: 'Cream', hint: 'Light panels and text on dark' },
  { key: 'espresso', label: 'Espresso', hint: 'Headings, dark bars and footer' },
  { key: 'blush', label: 'Blush', hint: 'Soft highlights and secondary text' },
];

const FONT_LABELS: Record<StoreTheme['fontHeading'], string> = {
  'Playfair Display': 'Playfair Display (Default Luxury)',
  'Cormorant Garamond': 'Cormorant Garamond (Editorial Elegance)',
  Georgia: 'Georgia (Classic Traditional)',
};

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

export default function AdminThemeEditorPage() {
  const { config, loadError, saving, status, save } = useAdminStoreConfig();
  const [theme, setTheme] = useState<StoreTheme | null>(null);

  useEffect(() => {
    if (config) setTheme(config.theme);
  }, [config]);

  if (!config || !theme) {
    return (
      <div className="space-y-6">
        <Header />
        <AdminLoading error={loadError} />
      </div>
    );
  }

  const set = <K extends keyof StoreTheme>(key: K, value: StoreTheme[K]) => setTheme((t) => (t ? { ...t, [key]: value } : t));
  const dirty = JSON.stringify(theme) !== JSON.stringify(config.theme);
  const invalid = COLOR_FIELDS.some((f) => !isHex(theme[f.key]));
  const radius = '1.25rem';

  return (
    <div className="space-y-6">
      <Header
        actions={
          <>
            <button
              onClick={() => setTheme(DEFAULT_THEME)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2B211C] border border-[#B8924A]/30 text-xs font-semibold text-[#E8D5C8] hover:bg-[#3C2F28] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Brand Defaults</span>
            </button>
            <button
              onClick={() => save({ theme }, 'Theme saved — refresh the storefront to see it.')}
              disabled={saving || !dirty || invalid}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B8924A] text-[#1B1512] font-bold text-xs hover:bg-[#997334] transition-colors shadow-gold-glow disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{dirty ? 'Save Theme Settings' : 'Saved'}</span>
            </button>
          </>
        }
      />

      <AdminStatusBanner status={status} />
      {dirty && !status && (
        <p className="text-xs text-amber-300">You have unsaved changes. The preview on the right shows them; the store updates after you save.</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Editor Controls */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-4">
            <h3 className="font-serif text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B8924A]" />
              <span>Brand Colours</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {COLOR_FIELDS.map(({ key, label, hint }) => (
                <div key={key}>
                  <label className="text-xs font-semibold text-[#E8D5C8] block">{label}</label>
                  <span className="text-[10px] text-[#E8D5C8]/50 block mb-1.5">{hint}</span>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={isHex(theme[key]) ? theme[key] : '#000000'}
                      onChange={(e) => set(key, e.target.value.toUpperCase())}
                      className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border border-[#B8924A]/40"
                    />
                    <input
                      type="text"
                      value={theme[key]}
                      onChange={(e) => set(key, e.target.value)}
                      className={`flex-1 px-3 py-2 rounded-lg bg-[#140D0B] border text-xs text-white font-mono focus:outline-none ${
                        isHex(theme[key]) ? 'border-[#B8924A]/40' : 'border-red-500'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-4">
            <h3 className="font-serif text-base font-bold text-white">Typography</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#E8D5C8] block mb-1.5">Heading Font Family</label>
                <select
                  value={theme.fontHeading}
                  onChange={(e) => set('fontHeading', e.target.value as StoreTheme['fontHeading'])}
                  className="w-full px-3 py-2 rounded-lg bg-[#140D0B] border border-[#B8924A]/40 text-xs text-white focus:outline-none"
                >
                  {HEADING_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {FONT_LABELS[f]}
                    </option>
                  ))}
                </select>
              </div>

            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-3">
            <h3 className="font-serif text-base font-bold text-white flex items-center justify-between">
              <span>360° 3D Drape Viewer</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={theme.enable3D}
                  onChange={(e) => set('enable3D', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#B8924A]" />
              </label>
            </h3>
            <p className="text-xs text-[#E8D5C8]/80 leading-relaxed">
              Shows the &ldquo;360° 3D Drape Viewer&rdquo; option on product pages. Turn off to show photos only.
            </p>
          </div>
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-5">
          <div
            className="sticky top-6 p-6 rounded-3xl border shadow-2xl space-y-4"
            style={{ backgroundColor: '#FAF7F2', color: theme.espresso, borderColor: `${theme.secondary}66` }}
          >
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: `${theme.secondary}4D` }}>
              <span className="text-xs uppercase tracking-widest font-bold flex items-center gap-1.5" style={{ color: theme.secondary }}>
                <Eye className="w-3.5 h-3.5" />
                <span>Live Preview</span>
              </span>
              <span className="text-[10px]" style={{ color: theme.primary }}>
                {dirty ? 'Unsaved' : 'Matches store'}
              </span>
            </div>

            <div className="p-4 bg-white border shadow-sm space-y-3" style={{ borderColor: `${theme.secondary}55`, borderRadius: radius }}>
              <div
                className="w-full h-36 relative overflow-hidden flex items-center justify-center font-bold"
                style={{ background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 100%)`, borderRadius: radius, color: theme.cream }}
              >
                <div className="text-center p-3">
                  <div className="text-sm" style={{ fontFamily: `'${theme.fontHeading}', Georgia, serif` }}>
                    Dhigaa Pure Kanchipuram Silk
                  </div>
                  <div className="text-[10px] opacity-80 mt-1">Where grace meets grandeur</div>
                </div>
              </div>

              <div>
                <h4 className="text-base font-bold" style={{ fontFamily: `'${theme.fontHeading}', Georgia, serif`, color: theme.espresso }}>
                  Aadya Royal Crimson Silk Saree
                </h4>
                <p className="text-xs mt-0.5" style={{ color: theme.primary }}>
                  Pure Gold Zari 2G Tested &bull; Korvai Temple Border
                </p>
                <div className="text-sm font-bold mt-2" style={{ color: theme.secondary }}>
                  ₹18,500
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button className="flex-1 py-2 text-xs font-semibold shadow" style={{ backgroundColor: theme.secondary, color: '#1B1512', borderRadius: radius }}>
                  Add to Bag
                </button>
                <button
                  className="px-3 py-2 text-xs font-semibold border"
                  style={{ borderColor: theme.secondary, color: theme.secondary, borderRadius: radius }}
                >
                  Enquire WA
                </button>
              </div>
            </div>

            <div className="p-3 text-xs" style={{ backgroundColor: theme.espresso, color: theme.cream, borderRadius: radius }}>
              Announcement bar &amp; footer use <span style={{ color: theme.secondary }}>espresso + gold</span>, with{' '}
              <span style={{ color: theme.blush }}>blush</span> secondary text.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Header({ actions }: { actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
          <Palette className="w-5 h-5 text-[#B8924A]" />
          <span>Theme &amp; Visual Identity Studio</span>
        </h2>
        <p className="text-xs text-[#E8D5C8]/80 mt-1">Brand colours and heading font for the storefront.</p>
      </div>
      {actions && <div className="flex items-center gap-2.5">{actions}</div>}
    </div>
  );
}
