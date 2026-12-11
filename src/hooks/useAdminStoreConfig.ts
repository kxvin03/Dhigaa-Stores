'use client';

import { useCallback, useEffect, useState } from 'react';
import type { StoreSettings, StoreTheme } from '@/lib/storeConfigShared';

export interface RazorpayStatus {
  configured: boolean;
  mode: 'LIVE' | 'TEST';
  keyIdHint: string | null;
}

interface AdminStoreConfig {
  settings: StoreSettings;
  theme: StoreTheme;
  razorpay: RazorpayStatus;
}

type Status = { kind: 'success' | 'error'; text: string } | null;

/** Loads and saves the store config for the admin Settings / Theme / CMS pages. */
export function useAdminStoreConfig() {
  const [config, setConfig] = useState<AdminStoreConfig | null>(null);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/store-config', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not load settings');
        if (!cancelled) setConfig(data);
      } catch (e: any) {
        if (!cancelled) setLoadError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const flash = useCallback((kind: 'success' | 'error', text: string) => {
    setStatus({ kind, text });
    if (kind === 'success') setTimeout(() => setStatus((s) => (s?.text === text ? null : s)), 4000);
  }, []);

  /** Saves only the keys passed. Returns true on success. */
  const save = useCallback(
    async (patch: { settings?: Partial<StoreSettings>; theme?: Partial<StoreTheme> }, successText: string) => {
      setSaving(true);
      setStatus(null);
      try {
        const res = await fetch('/api/admin/store-config', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not save');
        setConfig({ settings: data.settings, theme: data.theme, razorpay: data.razorpay });
        flash('success', successText);
        return true;
      } catch (e: any) {
        flash('error', e.message);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [flash]
  );

  return { config, loadError, saving, status, save };
}
