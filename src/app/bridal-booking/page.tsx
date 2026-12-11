'use client';

import React, { useState } from 'react';
import { Sparkles, Check, MessageCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { todayInIndia } from '@/lib/dates';

export default function BridalBookingPage() {
  const settings = useStoreSettings();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('10:30 AM - 12:30 PM');
  const [notes, setNotes] = useState('');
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
          type: 'BRIDAL_CONSULTATION',
          name,
          phone,
          email,
          date: appointmentDate,
          timeSlot,
          weddingDate,
          notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not reserve your consultation. Please try again.');
      setConfirmed(true);
    } catch (err: any) {
      setError(err.message || 'Could not reserve your consultation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage =
    `Vanakkam ${settings.storeName}! I would like to book a VIP Bridal Consultation for my wedding on ${weddingDate}. Patron: ${name}, Appointment Date: ${appointmentDate} at ${timeSlot}.`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/40 text-xs font-semibold text-secondary">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Exclusive Bridal Atelier</span>
        </div>
        <h1 className="font-serif text-3xl md:text-5xl font-bold text-espresso dark:text-cream">
          VIP Bridal Trousseau Consultation
        </h1>
        <p className="text-xs md:text-sm text-primary dark:text-blush leading-relaxed">
          Reserve private salon styling at our Erode boutique or through live video consultation. Explore pure Kanchipuram 3G gold zari muhurtham sarees, reception lehengas and family ensembles.
        </p>
      </div>

      {confirmed ? (
        <div className="p-8 rounded-3xl glass-card border border-secondary text-center space-y-4 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-500 text-emerald-600 mx-auto flex items-center justify-center">
            <Check className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-espresso dark:text-cream">
            Consultation Request Received!
          </h2>
          <p className="text-xs text-primary dark:text-blush">
            We look forward to hosting you on <strong>{appointmentDate} ({timeSlot})</strong>. Our head stylist will connect with you on WhatsApp ({phone}).
          </p>
          <a
            href={whatsappUrl(settings, whatsappMessage)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#25D366] text-white font-semibold text-xs shadow hover:bg-[#20ba5a] transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Confirm on WhatsApp Concierge</span>
          </a>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-8 rounded-3xl glass-card border border-secondary/30 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Bride / Family Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Soundarya Vaitheeswaran"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">WhatsApp Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 90928 06555"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-primary dark:text-blush font-semibold block mb-1">
                Email <span className="font-normal opacity-70">(optional)</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Auspicious Wedding / Muhurtham Date</label>
              <input
                type="date"
                required
                min={today}
                value={weddingDate}
                onChange={(e) => setWeddingDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Preferred Appointment Date</label>
              <input
                type="date"
                required
                min={today}
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-primary dark:text-blush font-semibold block mb-1">Preferred Time Slot</label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream focus:outline-none"
              >
                <option value="10:30 AM - 12:30 PM">Morning Slot (10:30 AM - 12:30 PM)</option>
                <option value="02:30 PM - 04:30 PM">Afternoon Slot (02:30 PM - 04:30 PM)</option>
                <option value="05:30 PM - 07:30 PM">Evening Golden Hour Slot (05:30 PM - 07:30 PM)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="text-primary dark:text-blush font-semibold block mb-1">
                Trousseau Preferences / Color Palette Desired
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Traditional Mustard & Crimson Korvai Muhurtham silk, Reception velvet lehenga..."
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
              <span>{submitting ? 'Reserving...' : 'Reserve VIP Bridal Salon Consultation'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

