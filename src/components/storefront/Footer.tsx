'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { MapPin, Phone, Mail, Instagram, MessageCircle } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { telUrl, whatsappUrl } from '@/lib/storeConfigShared';
import { socialLinks } from '@/data/storefront';

const SHOP_LINKS = [
  { href: '/collections/sarees', label: 'Sarees' },
  { href: '/collections/bridal-wear', label: 'Bridal' },
  { href: '/collections/salwar-suits', label: 'Salwar suits' },
  { href: '/collections/kurtis', label: 'Kurtis' },
  { href: '/collections/kids-pattu-pavadai', label: 'Kids pattu pavadai' },
  { href: '/collections/jewellery-accessories', label: 'Jewellery' },
  { href: '/shop?sort=newest', label: 'New arrivals' },
  { href: '/shop?sale=1', label: 'Sale' },
];

const HELP_LINKS = [
  { href: '/track-order', label: 'Track your order' },
  { href: '/shipping-and-returns', label: 'Shipping & returns' },
  { href: '/faq', label: 'FAQs' },
  { href: '/contact', label: 'Contact us' },
  { href: '/visit-store', label: 'Visit our store' },
  { href: '/custom-stitching', label: 'Blouse stitching' },
  { href: '/bridal-booking', label: 'Bridal consultation' },
];

const POLICY_LINKS = [
  { href: '/our-weavers', label: 'About us' },
  { href: '/privacy-policy', label: 'Privacy policy' },
  { href: '/terms', label: 'Terms of service' },
  { href: '/shipping-and-returns', label: 'Refund policy' },
];

const PAYMENT_METHODS = ['UPI', 'Visa', 'Mastercard', 'RuPay', 'Net banking'];

export default function Footer() {
  const settings = useStoreSettings();
  const pathname = usePathname() || '/';

  if (pathname.startsWith('/admin')) return null;

  return (
    <footer className="mt-auto border-t border-line bg-rt-bg text-rt-text">
      <Newsletter />

      <div className="retail-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-3" aria-label="Dhigaa Fashions, home">
            <span className="relative h-12 w-12 overflow-hidden rounded-full border border-line bg-rt-soft">
              <Image src="/assets/logo.png" alt="" fill sizes="48px" className="object-cover" />
            </span>
            <span className="font-serif text-2xl font-bold tracking-[0.2em] text-rt-text">DHIGAA</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-rt-text/70">
            Handwoven silk and cotton sarees, bridal wear and made-to-measure blouses from our atelier in Erode, Tamil Nadu.
          </p>
          <ul className="mt-5 space-y-2.5 text-sm text-rt-text/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rt-text" aria-hidden />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-rt-text" aria-hidden />
              <a href={telUrl(settings.phone)} className="hover:text-rt-muted">{settings.phone}</a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-rt-text" aria-hidden />
              <a href={`mailto:${settings.email}`} className="hover:text-rt-muted">{settings.email}</a>
            </li>
          </ul>
          <div className="mt-5 flex gap-3">
            {socialLinks.map((s) => (
              <a key={s.href} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:border-rt-text hover:text-rt-muted">
                <Instagram className="h-4 w-4" />
              </a>
            ))}
            <a href={whatsappUrl(settings)} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid h-9 w-9 place-items-center rounded-full border border-line hover:border-rt-text hover:text-rt-muted">
              <MessageCircle className="h-4 w-4" />
            </a>
          </div>
        </div>

        <FooterColumn title="Shop" links={SHOP_LINKS} />
        <FooterColumn title="Help" links={HELP_LINKS} />
        <FooterColumn title="Information" links={POLICY_LINKS} />
      </div>

      <div className="border-t border-line">
        <div className="retail-container flex flex-col items-center justify-between gap-4 py-6 text-xs text-rt-text/55 md:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
            {settings.gstin && <span className="ml-2">GSTIN: {settings.gstin}</span>}
          </p>
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Payment methods we accept">
            {[...PAYMENT_METHODS, ...(settings.codEnabled ? ['COD'] : [])].map((m) => (
              <li key={m} className="rounded border border-line px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-rt-text/75">
                {m}
              </li>
            ))}
          </ul>
          <Link href="/admin/login" className="text-rt-muted hover:text-rt-text">
            Staff login
          </Link>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-rt-text">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="text-rt-text/75 hover:text-rt-muted">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Newsletter signup. Saved as an enquiry (subject "Newsletter signup") so it shows in Admin → Enquiries. */
function Newsletter() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Newsletter subscriber',
          email: email.trim(),
          subject: 'Newsletter signup',
          message: 'Please add me to the Dhigaa Fashions newsletter.',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Something went wrong. Please try again.');
      setState('done');
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setState('error');
    }
  };

  return (
    <div className="border-b border-line">
      <div className="retail-container flex flex-col items-center gap-5 py-12 text-center lg:flex-row lg:justify-between lg:text-left">
        <div>
          <h2 className="font-serif text-2xl text-rt-text">Join our newsletter</h2>
          <p className="mt-1 text-sm text-rt-text/70">New arrivals, festive edits and offers, straight to your inbox.</p>
        </div>
        {state === 'done' ? (
          <p className="text-sm font-medium text-rt-text" role="status">
            Thank you for subscribing.
          </p>
        ) : (
          <form onSubmit={submit} className="w-full max-w-md">
            <div className="flex">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="min-w-0 flex-1 border border-line bg-transparent px-4 py-3 text-sm text-rt-text placeholder:text-rt-muted focus:border-rt-text focus:outline-none"
              />
              <button
                type="submit"
                disabled={state === 'sending'}
                className="bg-rt-btn px-6 text-xs font-bold uppercase tracking-[0.16em] text-rt-btn-text hover:bg-rt-btn-hover disabled:opacity-60"
              >
                {state === 'sending' ? 'Sending…' : 'Subscribe'}
              </button>
            </div>
            {state === 'error' && (
              <p className="mt-2 text-xs text-rt-save" role="alert">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
