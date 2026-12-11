'use client';

import React, { useState } from 'react';
import { MapPin, Check, MessageCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { todayInIndia } from '@/lib/dates';

export default function HomeTrialPage() {
  const settings = useStoreSettings();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('638011');
  const [preferredDate, setPreferredDate] = useState('');
  const [sareePreferences, setSareePreferences] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const today = todayInIndia();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'ERODE_HOME_TRIAL',
          name,
          phone,
          address,
          pincode,
          date: preferredDate,
          notes: sareePreferences,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not book your home trial. Please try again.');
      setConfirmed(true);
    } catch (err: any) {
      setError(err.message || 'Could not book your home trial. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage =
    `Vanakkam ${settings.storeName}! I would like to book a Doorstep Home Trial in Erode. Name: ${name}, Address: ${address}, Pincode: ${pincode}, Preferences: ${sareePreferences}.`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/40 text-xs font-semibold text-secondary">
          <MapPin className="w-3.5 h-3.5" />
          <span>Exclusive to Erode District</span>
        </div>
        <h1 className="font-serif text-3xl md:text-5xl font-bold text-espresso dark:text-cream">
          Doorstep Saree Home Trial
        </h1>
        <p className="text-xs md:text-sm text-primary dark:text-blush leading-relaxed">
          Experience our pure silk sarees in the comfort of your living room. Select up to 5 creations, and our stylist will bring them to your home in Erode for you and your family to preview before making a purchase.
        </p>
      </div>

      {confirmed ? (
        <div className="p-8 rounded-3xl glass-card border border-secondary text-center space-y-4 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-500 text-emerald-600 mx-auto flex items-center justify-center">
            <Check className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-espresso dark:text-cream">
            Home Trial Request Received!
          </h2>
          <p className="text-xs text-primary dark:text-blush">
            Our concierge will visit your residence on {preferredDate}. We will confirm the exact timing on WhatsApp ({phone}).
          </p>
          <a
            href={whatsappUrl(settings, whatsappMessage)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#25D366] text-white font-semibold text-xs shadow hover:bg-[#20ba5a] transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-8 rounded-3xl glass-card border border-secondary/30 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Your Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kavitha Natarajan"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 90928 06555"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-primary dark:text-blush font-semibold block mb-1">Residence Address in Erode</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Door No., Street, Colony, Landmark"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Erode PIN Code</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                title="6-digit Erode PIN code (638001 - 638115)"
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="638011"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Preferred Date</label>
              <input
                type="date"
                required
                min={today}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-primary dark:text-blush font-semibold block mb-1">
                Sarees & Colors You Wish to View
              </label>
              <textarea
                rows={3}
                value={sareePreferences}
                onChange={(e) => setSareePreferences(e.target.value)}
                placeholder="e.g. 3 Kanchipuram silks in Red, Mustard and Teal with pure gold zari borders"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-500/50 text-xs text-red-700 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-wait px-8 py-3.5 rounded-xl bg-gradient-to-r from-secondary to-[#997334] text-[#140D0B] font-bold text-xs uppercase tracking-wider hover:opacity-95 transition-all shadow-gold-glow active:scale-95"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Booking...' : 'Book Doorstep Home Trial'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

