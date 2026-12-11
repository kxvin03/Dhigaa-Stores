'use client';

/**
 * Small building blocks shared by the admin console pages, so every screen uses
 * the same dark espresso and gold look as the sidebar (admin/layout.tsx).
 */
import React, { useEffect, useRef } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#140D0B] border border-[#B8924A]/40 text-[#F5EEE2] placeholder:text-[#E8D5C8]/30 focus:outline-none focus:border-[#B8924A] disabled:opacity-50';
export const labelCls = 'text-[#E8D5C8] font-semibold block mb-1';

/** A titled group of fields inside an editor. */
export function Section({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h4 className="text-[11px] uppercase tracking-wider font-bold text-[#B8924A]">{title}</h4>
        {hint && <p className="mt-1 text-[#E8D5C8]/60">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Page heading with an optional action button on the right. */
export function PageHeader({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div>
        <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2.5">
          <Icon className="w-6 h-6 text-[#B8924A]" />
          {title}
        </h2>
        <p className="text-xs text-[#E8D5C8]/70 mt-1 max-w-2xl">{description}</p>
      </div>
      {action}
    </div>
  );
}

/** A content card. */
export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 p-5', className)}>{children}</div>;
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

const BUTTON: Record<ButtonVariant, string> = {
  primary: 'bg-[#B8924A] text-[#140D0B] hover:bg-[#997334] font-bold',
  secondary: 'bg-[#2B211C] border border-[#B8924A]/40 text-[#E8D5C8] hover:bg-[#3C2F28] font-semibold',
  danger: 'bg-red-950/50 border border-red-500/40 text-red-300 hover:bg-red-900/50 font-semibold',
  ghost: 'text-[#E8D5C8]/80 hover:text-white hover:bg-[#2B211C] font-semibold',
};

export function Button({
  variant = 'secondary',
  loading,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs transition-colors disabled:opacity-50',
        BUTTON[variant],
        className
      )}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

/** Checkbox styled as a selectable tile, with a hint underneath. */
export function ToggleTile({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        'flex items-start gap-2.5 p-3 rounded-xl border transition-colors',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        checked ? 'border-[#B8924A] bg-[#B8924A]/10' : 'border-[#B8924A]/25 bg-[#140D0B]'
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 accent-[#B8924A]"
      />
      <span>
        <span className="block font-semibold text-white">{label}</span>
        {hint && <span className="block text-[10px] text-[#E8D5C8]/60">{hint}</span>}
      </span>
    </label>
  );
}

/** Small rounded label used for types, placements and roles. */
export function Chip({ children, tone = 'gold' }: { children: React.ReactNode; tone?: 'gold' | 'green' | 'gray' | 'red' }) {
  const tones = {
    gold: 'bg-[#B8924A]/15 text-[#E5C884] border-[#B8924A]/40',
    green: 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40',
    gray: 'bg-gray-800/60 text-gray-400 border-gray-700',
    red: 'bg-red-950/50 text-red-300 border-red-500/40',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold', tones[tone])}>
      {children}
    </span>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/50 text-red-200 flex items-start gap-2 text-xs">
      <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function SuccessNote({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 flex items-start gap-2 text-xs">
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

/** Centered dialog with a header, scrolling body and footer. Closes on Escape. */
export function Modal({
  title,
  subtitle,
  onClose,
  footer,
  children,
  wide,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // Runs once: focus the first field and close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('.overflow-y-auto input, .overflow-y-auto select, .overflow-y-auto textarea')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div
        ref={ref}
        className={cn(
          'w-full bg-[#1E1714] border border-[#B8924A] rounded-3xl shadow-2xl max-h-[92vh] flex flex-col text-xs',
          wide ? 'max-w-3xl' : 'max-w-lg'
        )}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#B8924A]/30">
          <div>
            <h3 className="font-serif text-lg font-bold text-white">{title}</h3>
            {subtitle && <p className="text-[10px] text-[#B8924A] mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 space-y-5">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-[#B8924A]/30">{footer}</div>}
      </div>
    </div>
  );
}

/** fetch() for admin JSON APIs: throws the API's friendly error message on failure. */
export async function adminFetch<T = any>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    cache: 'no-store',
    ...rest,
    ...(json !== undefined
      ? { body: JSON.stringify(json), headers: { 'Content-Type': 'application/json', ...(rest.headers ?? {}) } }
      : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}
