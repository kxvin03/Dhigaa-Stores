'use client';

import React, { useEffect, useState } from 'react';
import { Users, Search, AlertCircle, RefreshCw } from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { whatsappNumber } from '@/lib/orders';

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  city: string;
  tier: string;
  points: number;
  birthDate: string | null;
  anniversaryDate: string | null;
  joinedAt: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
};

/** Birthdays/anniversaries are free-text strings; show "18 Apr" when they parse as dates. */
const formatMilestone = (value: string | null) => {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
};

const formatDate = (value: string | null) => {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
};

export default function AdminCustomersPage() {
  const [search, setSearch] = useState('');
  const [patrons, setPatrons] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/admin/customers', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not load customers');
      setPatrons(data.customers || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const q = search.trim().toLowerCase();
  const filtered = patrons.filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.phone || '').includes(search.trim())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#B8924A]" />
            <span>Boutique Patrons & Loyalty Tiers</span>
          </h2>
          <p className="text-xs text-[#E8D5C8]/80 mt-1">
            Registered patrons, their order history, loyalty balances and milestone celebrations.
          </p>
        </div>
        <button
          onClick={fetchCustomers}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2B211C] border border-[#B8924A]/40 text-xs font-semibold text-[#E8D5C8] hover:bg-[#3C2F28] transition-colors disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#B8924A] ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl text-xs flex items-center gap-2 border bg-red-950/60 border-red-500/50 text-red-200">
          <AlertCircle className="w-4 h-4 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Search */}
      <div className="p-4 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 flex items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8924A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patron name, phone, email..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#140D0B] border border-[#B8924A]/30 text-xs text-[#F5EEE2] focus:outline-none focus:border-[#B8924A]"
          />
        </div>
        {!loading && (
          <span className="text-[11px] text-[#E8D5C8]/70 whitespace-nowrap">
            {patrons.length} registered patron{patrons.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#140D0B] text-[#E8D5C8]/70 border-b border-[#B8924A]/20 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Patron</th>
                <th className="py-3.5 px-4">Loyalty Tier</th>
                <th className="py-3.5 px-4">Reward Points</th>
                <th className="py-3.5 px-4">Total Orders & Spend</th>
                <th className="py-3.5 px-4">Milestones</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B8924A]/15 text-[#F5EEE2]">
              {loading && patrons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#E8D5C8]/60">
                    Loading patrons...
                  </td>
                </tr>
              ) : patrons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#E8D5C8]/60">
                    No registered customers yet. Patrons who create an account will appear here.
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#E8D5C8]/60">
                    No patrons match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const wa = whatsappNumber(p.phone);
                  return (
                    <tr key={p.id} className="hover:bg-[#251D19] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{p.name}</div>
                        <div className="text-[10px] text-[#B8924A]">
                          {p.phone ? <>{p.phone} &bull; </> : null}
                          {p.email}
                        </div>
                        <div className="text-[10px] text-[#E8D5C8]/60">
                          {p.city || 'City not on file'} &bull; Joined {formatDate(p.joinedAt)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                            p.tier === 'PLATINUM'
                              ? 'bg-purple-950/60 text-purple-300 border border-purple-500/40'
                              : p.tier === 'GOLD'
                              ? 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
                              : 'bg-gray-800 text-gray-300'
                          }`}
                        >
                          {p.tier}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#B8924A]">{p.points} Pts</td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{formatINR(p.totalSpent)}</div>
                        <div className="text-[10px] text-[#E8D5C8]/60">
                          {p.ordersCount} order{p.ordersCount === 1 ? '' : 's'}
                          {p.lastOrderAt ? ` · last ${formatDate(p.lastOrderAt)}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-[#E8D5C8]">
                        <div>B&apos;day: {formatMilestone(p.birthDate)}</div>
                        <div>Anniv: {formatMilestone(p.anniversaryDate)}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          disabled={!wa}
                          title={wa ? 'Message on WhatsApp' : 'No phone number on file'}
                          onClick={() => {
                            const msg = encodeURIComponent(
                              `Vanakkam ${p.name}! Thank you for being a ${p.tier} patron of Dhigaa Fashions — you have ${p.points} loyalty points. Explore our new Kanchipuram silk curations.`
                            );
                            window.open(`https://wa.me/${wa}?text=${msg}`, '_blank');
                          }}
                          className="px-3 py-1 rounded bg-[#25D366]/20 text-[#25D366] text-xs font-semibold hover:bg-[#25D366]/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          WhatsApp
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
