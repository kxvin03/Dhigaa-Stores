'use client';

import React from 'react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';

export function AdminStatusBanner({ status }: { status: { kind: 'success' | 'error'; text: string } | null }) {
  if (!status) return null;
  const ok = status.kind === 'success';
  return (
    <div
      role={ok ? 'status' : 'alert'}
      className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
        ok ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200' : 'bg-red-950/60 border-red-500/50 text-red-200'
      }`}
    >
      {ok ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-red-400" />}
      <span>{status.text}</span>
    </div>
  );
}

export function AdminLoading({ error }: { error?: string }) {
  if (error) return <AdminStatusBanner status={{ kind: 'error', text: error }} />;
  return (
    <div className="py-16 flex items-center justify-center gap-2 text-xs text-[#E8D5C8]/70">
      <Loader2 className="w-4 h-4 animate-spin text-[#B8924A]" />
      <span>Loading…</span>
    </div>
  );
}
