'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  ShoppingBag,
  Package,
  AlertTriangle,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Share2,
  Truck,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { deliveryTypeLabel } from '@/lib/orders';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { whatsappUrl } from '@/lib/storeConfigShared';

type Metrics = {
  salesToday: number;
  salesYesterday: number;
  salesWeek: number;
  salesMonth: number;
  ordersMonth: number;
  ordersCount: number;
  pendingFulfillment: number;
  activeTailoring: number;
  lowStockCount: number;
  patronsCount: number;
  lowStockThreshold: number;
};

const timeAgo = (value: string) => {
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const statusBadge = (status: string) => {
  if (status === 'STITCHING') return 'bg-amber-900/60 text-amber-300 border border-amber-600/40';
  if (status === 'PLACED' || status === 'CONFIRMED') return 'bg-blue-900/60 text-blue-300 border border-blue-600/40';
  if (status === 'CANCELLED' || status === 'RETURNED') return 'bg-red-900/60 text-red-300 border border-red-600/40';
  return 'bg-emerald-900/60 text-emerald-300 border border-emerald-600/40';
};

export default function AdminDashboardPage() {
  const store = useStoreSettings();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/admin/dashboard', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not load the dashboard');
        setMetrics(data.metrics);
        setRecentOrders(data.recentOrders || []);
        setLowStockItems(data.lowStockItems || []);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSendDailyWhatsAppSummary = () => {
    if (!metrics) return;
    const text =
      `*${store.storeName.toUpperCase()} — DAILY EXECUTIVE BRIEFING*\n` +
        `Date: ${new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}\n\n` +
        `*Revenue Today:* ${formatINR(metrics.salesToday)}\n` +
        `*Last 7 Days:* ${formatINR(metrics.salesWeek)}\n` +
        `*This Month:* ${formatINR(metrics.salesMonth)} (${metrics.ordersMonth} orders)\n` +
        `*Orders Awaiting Dispatch:* ${metrics.pendingFulfillment}\n` +
        `*In Blouse Tailoring:* ${metrics.activeTailoring}\n` +
        `*Low Stock Alerts:* ${metrics.lowStockCount} items\n` +
        `*Registered Patrons:* ${metrics.patronsCount}\n\n` +
        `_${store.storeName} Atelier • Erode_`;
    window.open(whatsappUrl(store, text), '_blank');
  };

  const show = (value: string | number) => (metrics ? value : '—');

  let salesTrend: React.ReactNode = <span className="text-[#E8D5C8]/70">{loading ? 'Loading…' : ''}</span>;
  if (metrics) {
    if (metrics.salesYesterday > 0) {
      const change = ((metrics.salesToday - metrics.salesYesterday) / metrics.salesYesterday) * 100;
      const up = change >= 0;
      salesTrend = (
        <span className={`flex items-center gap-1 ${up ? 'text-emerald-400' : 'text-red-400'}`}>
          {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
          <span>
            {up ? '+' : ''}
            {change.toFixed(1)}% vs yesterday
          </span>
        </span>
      );
    } else {
      salesTrend = <span className="text-[#E8D5C8]/70">{formatINR(metrics.salesWeek)} in the last 7 days</span>;
    }
  }

  return (
    <div className="space-y-8">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl md:text-3xl font-bold text-white">
            Atelier Executive Console
          </h2>
          <p className="text-xs text-[#E8D5C8]/80 mt-1">
            Real-time operations, artisan orders and boutique performance at Erode.
            {metrics && (
              <span className="text-[#B8924A]">
                {' '}
                {metrics.patronsCount} registered patron{metrics.patronsCount === 1 ? '' : 's'} &bull;{' '}
                {metrics.ordersCount} order{metrics.ordersCount === 1 ? '' : 's'} all-time
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleSendDailyWhatsAppSummary}
            disabled={!metrics}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366]/20 border border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/30 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Send WhatsApp Sales Report</span>
          </button>

          <Link
            href="/admin/products"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B8924A] text-[#1B1512] font-semibold text-xs hover:bg-[#997334] transition-colors shadow-gold-glow"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Manage Products</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl text-xs flex items-center gap-2 border bg-red-950/60 border-red-500/50 text-red-200">
          <AlertCircle className="w-4 h-4 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#1E1714] border border-[#B8924A]/30 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-[#E8D5C8]/80">
            <span>Today&apos;s Gross Sales</span>
            <TrendingUp className="w-4 h-4 text-[#B8924A]" />
          </div>
          <div className="font-serif text-2xl font-bold text-white">
            {show(formatINR(metrics?.salesToday || 0))}
          </div>
          <div className="text-[11px]">{salesTrend}</div>
        </div>

        <div className="p-5 rounded-2xl bg-[#1E1714] border border-[#B8924A]/30 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-[#E8D5C8]/80">
            <span>This Month</span>
            <ShoppingBag className="w-4 h-4 text-[#B8924A]" />
          </div>
          <div className="font-serif text-2xl font-bold text-white">
            {show(formatINR(metrics?.salesMonth || 0))}
          </div>
          <div className="text-[11px] text-[#E8D5C8]/70">
            {metrics ? `${metrics.ordersMonth} sale${metrics.ordersMonth === 1 ? '' : 's'} this month` : ' '}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#1E1714] border border-[#B8924A]/30 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-[#E8D5C8]/80">
            <span>Awaiting Dispatch</span>
            <Truck className="w-4 h-4 text-[#B8924A]" />
          </div>
          <div className="font-serif text-2xl font-bold text-white">
            {show(`${metrics?.pendingFulfillment ?? 0} Orders`)}
          </div>
          <div className="text-[11px] text-amber-400">
            {metrics ? `${metrics.activeTailoring} in blouse stitching` : ' '}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#1E1714] border border-[#B8924A]/30 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-[#E8D5C8]/80">
            <span>Low Stock Critical</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="font-serif text-2xl font-bold text-white">
            {show(`${metrics?.lowStockCount ?? 0} Product${metrics?.lowStockCount === 1 ? '' : 's'}`)}
          </div>
          <div className="text-[11px] text-amber-400 font-semibold">
            {metrics ? `${metrics.lowStockThreshold} or fewer pieces remaining` : ' '}
          </div>
        </div>
      </div>

      {/* Main Two-Column Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders Stream (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#B8924A]" />
              <span>Live Order Stream</span>
            </h3>
            <Link
              href="/admin/orders"
              className="text-xs text-[#B8924A] hover:underline flex items-center gap-1"
            >
              <span>{metrics ? `View All ${metrics.ordersCount} Orders` : 'View All Orders'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#B8924A]/15">
            {loading ? (
              <div className="py-6 text-center text-xs text-[#E8D5C8]/60">Loading orders...</div>
            ) : recentOrders.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#E8D5C8]/60">
                No orders yet. New storefront orders will stream in here.
              </div>
            ) : (
              recentOrders.map((order) => (
                <div key={order.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white">{order.orderNumber}</span>
                      <span className="text-[10px] text-[#E8D5C8]/60">&bull; {timeAgo(order.createdAt)}</span>
                    </div>
                    <div className="text-xs text-[#E8D5C8] font-medium truncate">
                      {order.customer} &bull;{' '}
                      <span className="text-[#B8924A]">
                        {order.deliveryType === 'ERODE_SAMEDAY'
                          ? `${order.city || 'Erode'} (Same-Day)`
                          : order.city || deliveryTypeLabel(order.deliveryType)}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-400 truncate">{order.item}</div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-white">{formatINR(order.amount)}</div>
                    <span
                      className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadge(order.status)}`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Stock Alerts & Fast Replenish (1 col) */}
        <div className="p-6 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Stock Alerts</span>
            </h3>
            {lowStockItems.length > 0 && <span className="text-xs text-amber-400 font-bold">Action Needed</span>}
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="py-4 text-center text-xs text-[#E8D5C8]/60">Checking inventory...</div>
            ) : lowStockItems.length === 0 ? (
              <div className="py-4 text-center text-xs text-[#E8D5C8]/60">
                All products are well stocked.
              </div>
            ) : (
              lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[#140D0B] border border-amber-500/30 space-y-1.5"
                >
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="text-xs font-semibold text-white line-clamp-1">{item.name}</h4>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                        item.stock <= 0 ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {item.stock <= 0 ? 'Out of stock' : `Only ${item.stock} left`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-[#E8D5C8]/80">
                    <span>
                      SKU: {item.sku}
                      {!item.isPublished && <span className="ml-1 text-[#E8D5C8]/50">(hidden)</span>}
                    </span>
                    <span className="font-bold text-[#B8924A]">{formatINR(item.price)}</span>
                  </div>
                </div>
              ))
            )}
            {metrics && metrics.lowStockCount > lowStockItems.length && (
              <div className="text-[11px] text-[#E8D5C8]/60 text-center">
                + {metrics.lowStockCount - lowStockItems.length} more low-stock products
              </div>
            )}
          </div>

          <Link
            href="/admin/products"
            className="w-full py-2.5 rounded-xl border border-[#B8924A]/40 text-[#B8924A] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#B8924A]/10 transition-colors"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Update Loom Inventory</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
