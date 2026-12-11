'use client';

import React, { useState } from 'react';
import { Video, MessageCircle, Check, AlertCircle, Loader2 } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { whatsappUrl } from '@/lib/storeConfigShared';
import { todayInIndia } from '@/lib/dates';

export default function LiveVideoShoppingPage() {
  const settings = useStoreSettings();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('11:00 AM');
  const [category, setCategory] = useState('Pure Kanchipuram Silk Sarees');
  const [booked, setBooked] = useState(false);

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
          type: 'VIDEO_SHOPPING',
          name,
          phone,
          date,
          timeSlot: time,
          interest: category,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not schedule your video call. Please try again.');
      setBooked(true);
    } catch (err: any) {
      setError(err.message || 'Could not schedule your video call. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage =
    `Vanakkam ${settings.storeName}! I would like to schedule a Live Video Call on WhatsApp to view ${category}. My name is ${name}, requested slot: ${date} at ${time}.`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/40 text-xs font-semibold text-secondary">
          <Video className="w-3.5 h-3.5" />
          <span>Virtual Atelier Experience</span>
        </div>
        <h1 className="font-serif text-3xl md:text-5xl font-bold text-espresso dark:text-cream">
          Live WhatsApp Video Shopping
        </h1>
        <p className="text-xs md:text-sm text-primary dark:text-blush leading-relaxed">
          Shop our flagship collection from anywhere in the world. Our personal stylist will walk through the store with you, draping sarees, zooming into zari borders, and answering questions in real time.
        </p>
      </div>

      {booked ? (
        <div className="p-8 rounded-3xl glass-card border border-secondary text-center space-y-4 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-500 text-emerald-600 mx-auto flex items-center justify-center">
            <Check className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-espresso dark:text-cream">
            Video Call Scheduled!
          </h2>
          <p className="text-xs text-primary dark:text-blush">
            We will initiate the video session on {date} at {time} on WhatsApp ({phone}).
          </p>
          <a
            href={whatsappUrl(settings, whatsappMessage)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#25D366] text-white font-semibold text-xs shadow hover:bg-[#20ba5a] transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Connect on WhatsApp Now</span>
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
                placeholder="e.g. Ananya Sridharan"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">WhatsApp Mobile Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 90928 06555"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Date</label>
              <input
                type="date"
                required
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              />
            </div>

            <div>
              <label className="text-primary dark:text-blush font-semibold block mb-1">Preferred Time</label>
              <select
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              >
                <option value="11:00 AM">11:00 AM</option>
                <option value="01:00 PM">01:00 PM</option>
                <option value="03:30 PM">03:30 PM</option>
                <option value="06:00 PM">06:00 PM</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="text-primary dark:text-blush font-semibold block mb-1">
                Creations to Feature on the Call
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#1E1714] border border-secondary/40 text-espresso dark:text-cream"
              >
                <option value="Pure Kanchipuram Silk Sarees">Pure Kanchipuram Silk Sarees</option>
                <option value="Bridal Muhurtham Trousseau">Bridal Muhurtham Trousseau</option>
                <option value="Chettinad Handloom Cottons">Chettinad Handloom Cottons</option>
                <option value="Salwar Suits & Anarkalis">Salwar Suits & Anarkalis</option>
                <option value="Kids Pattu Pavadai">Kids Pattu Pavadai</option>
              </select>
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
              <span>{submitting ? 'Scheduling...' : 'Confirm Live Video Shopping Appointment'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

