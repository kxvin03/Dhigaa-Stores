'use client';

/* eslint-disable @next/next/no-img-element -- reference photos can come from any host */
import React, { useEffect, useState } from 'react';
import {
  Scissors,
  MapPin,
  Calendar,
  Clock,
  Check,
  AlertCircle,
  Mail,
  MessageSquare,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { todayInIndia } from '@/lib/dates';
import { whatsappLink } from '@/lib/whatsapp';

type Status = { kind: 'success' | 'error'; text: string } | null;
type Tab = 'stitching' | 'appointments' | 'hometrial' | 'enquiries';

interface StitchingRequest {
  id: string;
  orderId: string | null;
  order: { orderNumber: string } | null;
  customerName: string;
  phone: string;
  email: string;
  garmentType: string;
  neckDesign: string | null;
  sleeveType: string | null;
  bust: number | null;
  waist: number | null;
  blouseLength: number | null;
  shoulder: number | null;
  frontNeck: number | null;
  backNeck: number | null;
  sleeveLength: number | null;
  armHole: number | null;
  notes: string | null;
  referenceImageUrl: string | null;
  status: string;
  assignedTailor: string | null;
  priceEstimate: number;
  createdAt: string;
}

interface Booking {
  id: string;
  type: string;
  name: string;
  phone: string;
  email: string;
  date: string;
  timeSlot: string;
  notes: string | null;
  address: string | null;
  status: string;
  createdAt: string;
}

interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: string;
  createdAt: string;
}

const STITCHING_STATUSES = ['PENDING', 'MEASUREMENTS_CONFIRMED', 'STITCHING', 'READY', 'DISPATCHED'];
const BOOKING_STATUSES = ['CONFIRMED', 'COMPLETED', 'CANCELLED'];
const ENQUIRY_STATUSES = ['NEW', 'CONTACTED', 'RESOLVED'];

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-950/60 text-amber-400 border-amber-500/40',
  MEASUREMENTS_CONFIRMED: 'bg-sky-950/60 text-sky-300 border-sky-500/40',
  STITCHING: 'bg-purple-950/60 text-purple-300 border-purple-500/40',
  READY: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40',
  DISPATCHED: 'bg-[#2B211C] text-[#E8D5C8] border-[#B8924A]/40',
  CONFIRMED: 'bg-sky-950/60 text-sky-300 border-sky-500/40',
  COMPLETED: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40',
  CANCELLED: 'bg-red-950/60 text-red-300 border-red-500/40',
  NEW: 'bg-amber-950/60 text-amber-400 border-amber-500/40',
  CONTACTED: 'bg-sky-950/60 text-sky-300 border-sky-500/40',
  RESOLVED: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40',
};

const BOOKING_TYPE_LABEL: Record<string, string> = {
  BRIDAL_CONSULTATION: 'VIP Bridal Consultation',
  VIDEO_SHOPPING: 'Live WhatsApp Video Shopping',
  ERODE_HOME_TRIAL: 'Erode Doorstep Home Trial',
  STORE_VISIT: 'Store Visit',
};

const GARMENT_LABEL: Record<string, string> = {
  BLOUSE: 'Blouse',
  SALWAR: 'Salwar',
  PATTU_PAVADAI: 'Pattu Pavadai',
};

const label = (value: string) => value.replace(/_/g, ' ');

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDay(ymd: string) {
  const d = new Date(`${ymd}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function measurementsText(r: StitchingRequest): string {
  const parts: [string, number | null][] = [
    ['Bust', r.bust],
    ['Waist', r.waist],
    ['Length', r.blouseLength],
    ['Shoulder', r.shoulder],
    ['Front Neck', r.frontNeck],
    ['Back Neck', r.backNeck],
    ['Sleeve', r.sleeveLength],
    ['Arm Hole', r.armHole],
  ];
  const recorded = parts.filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => `${k}: ${v}"`);
  return recorded.length ? recorded.join(' | ') : 'No measurements recorded yet';
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
        STATUS_STYLE[status] ?? 'bg-[#140D0B] text-[#E8D5C8] border-[#B8924A]/30'
      }`}
    >
      {label(status)}
    </span>
  );
}

function StatusSelect({
  value,
  options,
  disabled,
  onChange,
}: {
  value: string;
  options: string[];
  disabled: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Change status"
      className="px-2 py-1 rounded-lg bg-[#140D0B] border border-[#B8924A]/30 text-xs text-white focus:outline-none disabled:opacity-50"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {label(o)}
        </option>
      ))}
    </select>
  );
}

function WhatsAppButton({ phone, message, text }: { phone: string | null; message: string; text: string }) {
  const href = whatsappLink(phone, message);
  if (!href) {
    return (
      <span className="px-3 py-1 rounded-lg border border-gray-700 text-gray-500 text-xs" title="No usable phone number">
        No WhatsApp number
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="px-3 py-1 rounded-lg bg-[#25D366]/20 border border-[#25D366]/40 text-[#25D366] text-xs font-semibold hover:bg-[#25D366]/30 transition-colors"
    >
      {text}
    </a>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="p-10 rounded-2xl bg-[#1E1714] border border-dashed border-[#B8924A]/30 text-center text-xs text-[#E8D5C8]/70">
      {text}
    </div>
  );
}

export default function AdminStitchingBookingsPage() {
  const [tab, setTab] = useState<Tab>('stitching');
  const [stitching, setStitching] = useState<StitchingRequest[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(null);
  // Unsaved tailor / price edits per stitching request
  const [drafts, setDrafts] = useState<Record<string, { tailor: string; price: string }>>({});
  const today = todayInIndia();

  const flash = (kind: 'success' | 'error', text: string) => {
    setStatus({ kind, text });
    setTimeout(() => setStatus((s) => (s?.text === text ? null : s)), 4000);
  };

  const fetchAll = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/bookings', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not load bookings');
      setStitching(data.stitchingRequests || []);
      setBookings(data.bookings || []);
      setEnquiries(data.enquiries || []);
      setDrafts({});
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const patch = async (url: string, body: Record<string, unknown>, fallback: string) => {
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || fallback);
    return data;
  };

  const updateStitching = async (r: StitchingRequest, body: Record<string, unknown>, successText: string) => {
    setBusyId(r.id);
    try {
      const data = await patch(`/api/admin/stitching/${r.id}`, body, 'Could not update the stitching request');
      setStitching((prev) => prev.map((x) => (x.id === r.id ? data.stitchingRequest : x)));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[r.id];
        return next;
      });
      flash('success', successText);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setBusyId(null);
    }
  };

  const updateBooking = async (b: Booking, newStatus: string) => {
    setBusyId(b.id);
    try {
      const data = await patch(`/api/admin/bookings/${b.id}`, { status: newStatus }, 'Could not update the booking');
      setBookings((prev) => prev.map((x) => (x.id === b.id ? data.booking : x)));
      flash('success', `${b.name}'s booking marked ${label(newStatus).toLowerCase()}`);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setBusyId(null);
    }
  };

  const updateEnquiry = async (q: Enquiry, newStatus: string) => {
    setBusyId(q.id);
    try {
      const data = await patch(`/api/admin/enquiries/${q.id}`, { status: newStatus }, 'Could not update the enquiry');
      setEnquiries((prev) => prev.map((x) => (x.id === q.id ? data.enquiry : x)));
      flash('success', `Enquiry from ${q.name} marked ${label(newStatus).toLowerCase()}`);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setBusyId(null);
    }
  };

  const appointments = bookings.filter((b) => b.type !== 'ERODE_HOME_TRIAL');
  const homeTrials = bookings.filter((b) => b.type === 'ERODE_HOME_TRIAL');

  const openStitching = stitching.filter((r) => r.status !== 'DISPATCHED').length;
  const openAppointments = appointments.filter((b) => b.status === 'CONFIRMED').length;
  const openTrials = homeTrials.filter((b) => b.status === 'CONFIRMED').length;
  const newEnquiries = enquiries.filter((q) => q.status === 'NEW').length;

  const tabs: { id: Tab; text: string; total: number; open: number }[] = [
    { id: 'stitching', text: 'Custom Stitching', total: stitching.length, open: openStitching },
    { id: 'appointments', text: 'Bridal & Video Appointments', total: appointments.length, open: openAppointments },
    { id: 'hometrial', text: 'Erode Doorstep Home Trials', total: homeTrials.length, open: openTrials },
    { id: 'enquiries', text: 'Enquiries', total: enquiries.length, open: newEnquiries },
  ];

  const renderBookingCard = (b: Booking) => {
    const isPast = b.status === 'CONFIRMED' && b.date < today;
    return (
      <div key={b.id} className="p-5 rounded-2xl bg-[#1E1714] border border-[#B8924A]/30 space-y-3">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
          <div>
            <h4 className="font-serif text-base font-bold text-white">{b.name}</h4>
            <div className="text-xs text-[#B8924A] font-medium">
              {b.phone}
              {b.email && <> &bull; {b.email}</>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {b.type !== 'ERODE_HOME_TRIAL' && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-500/40">
                {BOOKING_TYPE_LABEL[b.type] ?? label(b.type)}
              </span>
            )}
            <StatusBadge status={b.status} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#E8D5C8]/80">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#B8924A]" />
            <span>{formatDay(b.date)}</span>
            {isPast && <span className="text-[10px] text-amber-400">(date passed)</span>}
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#B8924A]" />
            <span>{b.timeSlot}</span>
          </div>
        </div>

        {b.address && (
          <div className="flex items-start gap-2 text-xs text-[#E8D5C8]">
            <MapPin className="w-4 h-4 text-[#B8924A] shrink-0 mt-0.5" />
            <span>{b.address}</span>
          </div>
        )}

        {b.notes && (
          <div className="text-xs text-[#E8D5C8] bg-[#140D0B] p-2.5 rounded-xl border border-[#B8924A]/20 whitespace-pre-line">
            {b.type === 'ERODE_HOME_TRIAL' && <strong>Selection requested: </strong>}
            {b.notes}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#B8924A]/15">
          <span className="text-[10px] text-[#E8D5C8]/50">Requested {formatDateTime(b.createdAt)}</span>
          <div className="flex flex-wrap items-center gap-2">
            <StatusSelect
              value={b.status}
              options={BOOKING_STATUSES}
              disabled={busyId === b.id}
              onChange={(v) => updateBooking(b, v)}
            />
            <WhatsAppButton
              phone={b.phone}
              text="Confirm on WhatsApp"
              message={`Vanakkam ${b.name}! We look forward to hosting your ${
                BOOKING_TYPE_LABEL[b.type] ?? label(b.type)
              } on ${formatDay(b.date)} (${b.timeSlot}). Dhigaa Fashions Atelier, Erode.`}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
            <Scissors className="w-5 h-5 text-[#B8924A]" />
            <span>Bespoke Tailoring & Patron Appointments</span>
          </h2>
          <p className="text-xs text-[#E8D5C8]/80 mt-1">
            Manage custom blouse stitching measurements, master tailor allocations, bridal appointments, Erode home
            trials and customer enquiries.
          </p>
        </div>
        <button
          onClick={fetchAll}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2B211C] border border-[#B8924A]/40 text-xs font-semibold text-[#E8D5C8] hover:bg-[#3C2F28] transition-colors disabled:opacity-60 self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#B8924A] ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#B8924A]/20 pb-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              tab === t.id ? 'bg-[#B8924A] text-[#1B1512]' : 'text-[#E8D5C8]/80 hover:text-white'
            }`}
          >
            {t.text} ({t.total})
            {t.open > 0 && t.open !== t.total && (
              <span className={tab === t.id ? 'ml-1 opacity-70' : 'ml-1 text-amber-400'}>&bull; {t.open} open</span>
            )}
          </button>
        ))}
      </div>

      {loading && stitching.length + bookings.length + enquiries.length === 0 ? (
        <div className="p-10 flex items-center justify-center gap-2 text-xs text-[#E8D5C8]/70">
          <Loader2 className="w-4 h-4 animate-spin text-[#B8924A]" />
          <span>Loading requests...</span>
        </div>
      ) : (
        <>
          {/* Stitching Tab */}
          {tab === 'stitching' && (
            <div className="space-y-4">
              {stitching.length === 0 && (
                <EmptyState text="No custom stitching requests yet. Requests submitted from the Custom Stitching page will appear here." />
              )}
              {stitching.map((r) => {
                const draft = drafts[r.id] ?? { tailor: r.assignedTailor ?? '', price: String(r.priceEstimate) };
                const dirty =
                  draft.tailor.trim() !== (r.assignedTailor ?? '') || Number(draft.price) !== r.priceEstimate;
                const busy = busyId === r.id;
                const design = [GARMENT_LABEL[r.garmentType] ?? label(r.garmentType), r.neckDesign, r.sleeveType]
                  .filter(Boolean)
                  .join(' • ');
                return (
                  <div key={r.id} className="p-5 rounded-2xl bg-[#1E1714] border border-[#B8924A]/30 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#B8924A]/15 pb-2">
                      <div>
                        <div className="font-mono text-xs font-bold text-white">
                          STITCH-{r.id.slice(0, 8).toUpperCase()}
                          {r.order && (
                            <span className="ml-2 font-sans font-normal text-[#E8D5C8]/70">
                              Order {r.order.orderNumber}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-[#B8924A]">
                          {r.customerName} &bull; {r.phone}
                          {r.email && <> &bull; {r.email}</>}
                        </div>
                        <div className="text-[10px] text-[#E8D5C8]/50 mt-0.5">Submitted {formatDateTime(r.createdAt)}</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5">
                          <span className="text-[11px] text-[#E8D5C8]/70">Assigned Tailor:</span>
                          <input
                            type="text"
                            value={draft.tailor}
                            maxLength={100}
                            placeholder="Unassigned"
                            onChange={(e) => setDrafts((p) => ({ ...p, [r.id]: { ...draft, tailor: e.target.value } }))}
                            className="w-40 px-2 py-1 rounded bg-[#140D0B] border border-[#B8924A]/30 text-xs font-bold text-white placeholder:text-gray-500 placeholder:font-normal focus:outline-none"
                          />
                        </label>
                        <label className="flex items-center gap-1.5">
                          <span className="text-[11px] text-[#E8D5C8]/70">Estimate ₹</span>
                          <input
                            type="number"
                            min={0}
                            step={1}
                            value={draft.price}
                            onChange={(e) => setDrafts((p) => ({ ...p, [r.id]: { ...draft, price: e.target.value } }))}
                            className="w-20 px-2 py-1 rounded bg-[#140D0B] border border-[#B8924A]/30 text-xs font-bold text-white focus:outline-none"
                          />
                        </label>
                        {dirty && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              updateStitching(
                                r,
                                { assignedTailor: draft.tailor, priceEstimate: draft.price },
                                `Saved tailor & estimate for ${r.customerName}`
                              )
                            }
                            className="px-2.5 py-1 rounded bg-[#B8924A] text-[#1B1512] text-xs font-semibold disabled:opacity-60"
                          >
                            Save
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-[#E8D5C8]/70 font-medium">Garment & Design Style:</div>
                        <div className="text-white font-semibold mt-0.5">{design}</div>
                        <div className="text-[11px] text-[#B8924A] mt-1">Estimate: {formatINR(r.priceEstimate)}</div>
                        {r.notes && (
                          <div className="text-[11px] text-[#E8D5C8] mt-1 whitespace-pre-line">{r.notes}</div>
                        )}
                        {r.referenceImageUrl && (
                          <a
                            href={r.referenceImageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block mt-2 text-[11px] text-[#B8924A] underline"
                          >
                            View reference image
                          </a>
                        )}
                      </div>
                      <div>
                        <div className="text-[#E8D5C8]/70 font-medium">Recorded Anatomical Measurements:</div>
                        <div className="text-[#F5EEE2] bg-[#140D0B] p-2 rounded-lg border border-[#B8924A]/20 font-mono text-[11px] mt-0.5">
                          {measurementsText(r)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#B8924A]/15">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={r.status} />
                        <StatusSelect
                          value={r.status}
                          options={STITCHING_STATUSES}
                          disabled={busy}
                          onChange={(v) => updateStitching(r, { status: v }, `${r.customerName}'s order marked ${label(v).toLowerCase()}`)}
                        />
                      </div>

                      <div className="flex gap-2">
                        <WhatsAppButton
                          phone={r.phone}
                          text="WhatsApp Patron"
                          message={`Vanakkam ${r.customerName}! Update on your bespoke ${
                            GARMENT_LABEL[r.garmentType]?.toLowerCase() ?? 'garment'
                          } stitching at Dhigaa Atelier: ${label(r.status).toLowerCase()}.`}
                        />
                        {r.status !== 'READY' && r.status !== 'DISPATCHED' && (
                          <button
                            disabled={busy}
                            onClick={() => updateStitching(r, { status: 'READY' }, `${r.customerName}'s order marked ready`)}
                            className="px-3 py-1 rounded-lg bg-[#B8924A] text-[#1B1512] text-xs font-semibold disabled:opacity-60"
                          >
                            Mark Ready
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bridal & Video Tab */}
          {tab === 'appointments' && (
            <div className="space-y-4">
              {appointments.length === 0 && (
                <EmptyState text="No bridal consultations or video shopping calls booked yet." />
              )}
              {appointments.map(renderBookingCard)}
            </div>
          )}

          {/* Home Trial Tab */}
          {tab === 'hometrial' && (
            <div className="space-y-4">
              {homeTrials.length === 0 && <EmptyState text="No Erode doorstep home trials requested yet." />}
              {homeTrials.map(renderBookingCard)}
            </div>
          )}

          {/* Enquiries Tab */}
          {tab === 'enquiries' && (
            <div className="space-y-4">
              {enquiries.length === 0 && (
                <EmptyState text="No enquiries yet. Messages sent from the Contact page will appear here." />
              )}
              {enquiries.map((q) => (
                <div key={q.id} className="p-5 rounded-2xl bg-[#1E1714] border border-[#B8924A]/30 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                    <div>
                      <h4 className="font-serif text-base font-bold text-white">{q.name}</h4>
                      <div className="text-xs text-[#B8924A] font-medium">
                        {q.email}
                        {q.phone && <> &bull; {q.phone}</>}
                      </div>
                    </div>
                    <StatusBadge status={q.status} />
                  </div>

                  {q.subject && <div className="text-xs font-semibold text-white">{q.subject}</div>}
                  <div className="text-xs text-[#E8D5C8] bg-[#140D0B] p-2.5 rounded-xl border border-[#B8924A]/20 whitespace-pre-line">
                    {q.message}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#B8924A]/15">
                    <span className="text-[10px] text-[#E8D5C8]/50">Received {formatDateTime(q.createdAt)}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusSelect
                        value={q.status}
                        options={ENQUIRY_STATUSES}
                        disabled={busyId === q.id}
                        onChange={(v) => updateEnquiry(q, v)}
                      />
                      <a
                        href={`mailto:${q.email}?subject=${encodeURIComponent(
                          q.subject ? `Re: ${q.subject}` : 'Your enquiry with Dhigaa Fashions'
                        )}`}
                        className="flex items-center gap-1 px-3 py-1 rounded-lg border border-[#B8924A]/40 text-[#E8D5C8] text-xs font-semibold hover:bg-[#2B211C] transition-colors"
                      >
                        <Mail className="w-3 h-3" />
                        <span>Email</span>
                      </a>
                      {q.phone && (
                        <WhatsAppButton
                          phone={q.phone}
                          text="WhatsApp"
                          message={`Vanakkam ${q.name}! Thank you for contacting Dhigaa Fashions.`}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
