'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  Search,
  FileText,
  Truck,
  MessageCircle,
  Eye,
  X,
  Check,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { useStoreSettings } from '@/context/StoreConfigContext';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  deliveryTypeLabel,
  downloadInvoice,
  formatOrderDate,
  formatShippingAddress,
  parseAddOns,
  whatsappNumber,
} from '@/lib/orders';

type Status = { kind: 'success' | 'error'; text: string } | null;

type OrderForm = {
  status: string;
  paymentStatus: string;
  courierPartner: string;
  trackingNumber: string;
  estimatedDelivery: string;
  notes: string;
};

const formFromOrder = (o: any): OrderForm => ({
  status: o.status,
  paymentStatus: o.paymentStatus,
  courierPartner: o.courierPartner || '',
  trackingNumber: o.trackingNumber || '',
  estimatedDelivery: o.estimatedDelivery || '',
  notes: o.notes || '',
});

const paymentBadge = (paymentStatus: string) =>
  paymentStatus === 'PAID'
    ? 'text-emerald-400'
    : paymentStatus === 'FAILED'
    ? 'text-red-400'
    : paymentStatus === 'REFUNDED'
    ? 'text-purple-300'
    : 'text-amber-400';

const inputClass =
  'w-full px-3 py-2 rounded-xl bg-[#140D0B] border border-[#B8924A]/30 text-xs text-[#F5EEE2] focus:outline-none focus:border-[#B8924A]';

export default function AdminOrdersPage() {
  const store = useStoreSettings();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [form, setForm] = useState<OrderForm | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const flash = (kind: 'success' | 'error', text: string) => {
    setStatus({ kind, text });
    setTimeout(() => setStatus((s) => (s?.text === text ? null : s)), 4000);
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/orders', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not load orders');
      setOrders(data.orders || []);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const openOrder = (order: any) => {
    setSelectedOrder(order);
    setForm(formFromOrder(order));
  };

  const closeOrder = () => {
    setSelectedOrder(null);
    setForm(null);
  };

  /** PATCHes the order and swaps the saved copy into the list (and the open detail panel). */
  const saveOrder = async (order: any, changes: Partial<OrderForm>, successText: string) => {
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update the order');
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order : o)));
      if (selectedOrder && selectedOrder.id === order.id) {
        setSelectedOrder(data.order);
        setForm(formFromOrder(data.order));
      }
      flash('success', successText);
      return true;
    } catch (e: any) {
      flash('error', e.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateStatus = (order: any, newStatus: string) => {
    if (newStatus === order.status) return;
    if (
      (newStatus === 'CANCELLED' || newStatus === 'RETURNED') &&
      !confirm(`Mark order ${order.orderNumber} as ${newStatus}? It will no longer count towards sales.`)
    ) {
      return;
    }
    saveOrder(order, { status: newStatus }, `${order.orderNumber} marked ${newStatus}`);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !form) return;
    await saveOrder(selectedOrder, form, `${selectedOrder.orderNumber} saved`);
  };

  const handleDownloadInvoicePDF = (order: any) => {
    downloadInvoice(order, store);
  };

  const handleSendWhatsAppUpdate = (order: any) => {
    const phone = whatsappNumber(order.customerPhone);
    if (!phone) {
      flash('error', `${order.orderNumber} has no phone number on file`);
      return;
    }
    const tracking = [order.courierPartner, order.trackingNumber].filter(Boolean).join(' - ');
    const text = encodeURIComponent(
      `Vanakkam ${order.customerName}! 🌸\n` +
        `Your ${store.storeName} order *${order.orderNumber}* is currently: *${order.status}*.\n` +
        `Tracking / Courier: ${tracking || 'Local Erode Concierge'}\n` +
        `Delivery Type: ${deliveryTypeLabel(order.deliveryType)}\n` +
        (order.estimatedDelivery ? `Estimated Delivery: ${order.estimatedDelivery}\n` : '') +
        `\n${store.storeName} Concierge: ${store.phone}`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: orders.length };
    for (let i = 0; i < orders.length; i++) {
      counts[orders[i].status] = (counts[orders[i].status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  const q = search.trim().toLowerCase();
  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q) ||
      o.customerPhone.includes(search.trim()) ||
      (o.trackingNumber || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#B8924A]" />
            <span>Order Fulfillment & Dispatch</span>
          </h2>
          <p className="text-xs text-[#E8D5C8]/80 mt-1">
            Track customer orders, manage custom tailoring stages, and issue tax invoices
          </p>
        </div>
        <button
          onClick={fetchOrders}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2B211C] border border-[#B8924A]/40 text-xs font-semibold text-[#E8D5C8] hover:bg-[#3C2F28] transition-colors disabled:opacity-60 self-start sm:self-auto"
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

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8924A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number, patron name, phone..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#140D0B] border border-[#B8924A]/30 text-xs text-[#F5EEE2] focus:outline-none focus:border-[#B8924A]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {['ALL', ...ORDER_STATUSES].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === s
                  ? 'bg-[#B8924A] text-[#1B1512]'
                  : 'bg-[#140D0B] text-[#E8D5C8]/80 hover:text-white border border-[#B8924A]/20'
              }`}
            >
              {s}
              {statusCounts[s] ? <span className="ml-1 opacity-70">({statusCounts[s]})</span> : null}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#140D0B] text-[#E8D5C8]/70 border-b border-[#B8924A]/20 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Order ID & Date</th>
                <th className="py-3.5 px-4">Patron Details</th>
                <th className="py-3.5 px-4">Delivery Type</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Fulfillment Stage</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B8924A]/15 text-[#F5EEE2]">
              {loading && orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#E8D5C8]/60">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#E8D5C8]/60">
                    No orders yet. New orders from the storefront checkout will appear here.
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#E8D5C8]/60">
                    No orders match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const busy = busyId === order.id;
                  return (
                    <tr
                      key={order.id}
                      className={`hover:bg-[#251D19] transition-colors ${busy ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-white">{order.orderNumber}</div>
                        <div className="text-[10px] text-[#E8D5C8]/60 mt-0.5">{formatOrderDate(order.createdAt)}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{order.customerName}</div>
                        <div className="text-[10px] text-[#B8924A]">{order.customerPhone}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                            order.deliveryType === 'ERODE_SAMEDAY'
                              ? 'bg-purple-950/60 text-purple-300 border border-purple-500/40'
                              : 'bg-gray-800 text-gray-300'
                          }`}
                        >
                          {deliveryTypeLabel(order.deliveryType)}
                        </span>
                        {order.trackingNumber && (
                          <div className="text-[10px] text-[#E8D5C8]/60 mt-1 flex items-center gap-1">
                            <Truck className="w-3 h-3" />
                            <span className="font-mono">{order.trackingNumber}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{formatINR(order.totalAmount)}</div>
                        <div className={`text-[10px] font-semibold ${paymentBadge(order.paymentStatus)}`}>
                          {order.paymentMethod} &bull; {order.paymentStatus}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={order.status}
                          disabled={busy}
                          onChange={(e) => handleUpdateStatus(order, e.target.value)}
                          className="px-2.5 py-1 rounded bg-[#140D0B] border border-[#B8924A]/40 text-[11px] font-semibold text-[#B8924A] focus:outline-none"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openOrder(order)}
                            title="View & edit order"
                            className="p-1.5 rounded-lg bg-[#2B211C] hover:bg-[#3C2F28] text-[#E8D5C8] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDownloadInvoicePDF(order)}
                            title="Download GST Invoice"
                            className="p-1.5 rounded-lg bg-[#2B211C] hover:bg-[#3C2F28] text-[#B8924A] transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleSendWhatsAppUpdate(order)}
                            title="Send WhatsApp Update"
                            className="p-1.5 rounded-lg bg-[#25D366]/20 hover:bg-[#25D366]/30 text-[#25D366] transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order detail & fulfilment editor */}
      {selectedOrder && form && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center overflow-y-auto p-4"
          onClick={closeOrder}
        >
          <div
            className="w-full max-w-3xl my-8 rounded-2xl bg-[#1E1714] border border-[#B8924A]/30 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 p-5 border-b border-[#B8924A]/20">
              <div>
                <div className="font-mono text-sm font-bold text-[#B8924A]">{selectedOrder.orderNumber}</div>
                <div className="text-[11px] text-[#E8D5C8]/70 mt-0.5">
                  Placed {formatOrderDate(selectedOrder.createdAt)} &bull; {deliveryTypeLabel(selectedOrder.deliveryType)}
                </div>
              </div>
              <button
                onClick={closeOrder}
                className="p-1.5 rounded-lg text-[#E8D5C8]/70 hover:text-white hover:bg-[#2B211C]"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-[#E8D5C8]">
              <div className="space-y-1">
                <h4 className="text-[10px] uppercase tracking-wider font-bold text-[#B8924A]">Patron</h4>
                <div className="font-semibold text-white">{selectedOrder.customerName}</div>
                <div>{selectedOrder.customerPhone}</div>
                <div>{selectedOrder.customerEmail}</div>
              </div>
              <div className="space-y-1">
                <h4 className="text-[10px] uppercase tracking-wider font-bold text-[#B8924A]">Ship To</h4>
                <div>{formatShippingAddress(selectedOrder.shippingAddressJson) || '-'}</div>
              </div>
            </div>

            <div className="px-5">
              <h4 className="text-[10px] uppercase tracking-wider font-bold text-[#B8924A] mb-2">Items</h4>
              <div className="rounded-xl bg-[#140D0B] border border-[#B8924A]/20 divide-y divide-[#B8924A]/15">
                {(selectedOrder.orderItems || []).map((item: any) => {
                  const addOns = parseAddOns(item.addOnsJson);
                  return (
                    <div key={item.id} className="p-3 flex justify-between gap-4 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-white">{item.productName}</div>
                        {item.variantTitle && <div className="text-[10px] text-[#E8D5C8]/70">{item.variantTitle}</div>}
                        {addOns.length > 0 && (
                          <div className="text-[10px] text-[#B8924A] mt-0.5">
                            + {addOns.map((a) => a.name).join(', ')}
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0 text-[#E8D5C8]">
                        <div>
                          {item.quantity} &times; {formatINR(item.price)}
                        </div>
                        <div className="font-bold text-white">{formatINR(item.price * item.quantity)}</div>
                      </div>
                    </div>
                  );
                })}
                <div className="p-3 text-xs space-y-1 text-[#E8D5C8]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatINR(selectedOrder.subtotal)}</span>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between">
                      <span>Discount{selectedOrder.couponCode ? ` (${selectedOrder.couponCode})` : ''}</span>
                      <span>-{formatINR(selectedOrder.discountAmount)}</span>
                    </div>
                  )}
                  {selectedOrder.shippingAmount > 0 && (
                    <div className="flex justify-between">
                      <span>Shipping & handling</span>
                      <span>{formatINR(selectedOrder.shippingAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>GST</span>
                    <span>{formatINR(selectedOrder.taxGst)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-white pt-1 border-t border-[#B8924A]/15">
                    <span>Total</span>
                    <span>{formatINR(selectedOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>
              {selectedOrder.payment && (
                <div className="text-[10px] text-[#E8D5C8]/60 mt-2">
                  Gateway record: {selectedOrder.payment.status}
                  {selectedOrder.payment.razorpayPaymentId ? ` · ${selectedOrder.payment.razorpayPaymentId}` : ''}
                  {selectedOrder.payment.razorpayOrderId ? ` · ${selectedOrder.payment.razorpayOrderId}` : ''}
                </div>
              )}
            </div>

            <form onSubmit={handleSaveDetails} className="p-5 space-y-4">
              <h4 className="text-[10px] uppercase tracking-wider font-bold text-[#B8924A]">Fulfilment & Payment</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-[11px] text-[#E8D5C8]/80">
                  <span>Order status</span>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className={inputClass}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-[11px] text-[#E8D5C8]/80">
                  <span>Payment status ({selectedOrder.paymentMethod})</span>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
                    className={inputClass}
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-[11px] text-[#E8D5C8]/80">
                  <span>Courier partner</span>
                  <input
                    type="text"
                    value={form.courierPartner}
                    maxLength={120}
                    onChange={(e) => setForm({ ...form, courierPartner: e.target.value })}
                    placeholder="e.g. Blue Dart, DTDC, Erode Concierge"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1 text-[11px] text-[#E8D5C8]/80">
                  <span>Tracking number</span>
                  <input
                    type="text"
                    value={form.trackingNumber}
                    maxLength={120}
                    onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })}
                    placeholder="Courier waybill / AWB"
                    className={`${inputClass} font-mono`}
                  />
                </label>
                <label className="space-y-1 text-[11px] text-[#E8D5C8]/80 sm:col-span-2">
                  <span>Estimated delivery (shown to the customer)</span>
                  <input
                    type="text"
                    value={form.estimatedDelivery}
                    maxLength={120}
                    onChange={(e) => setForm({ ...form, estimatedDelivery: e.target.value })}
                    placeholder="e.g. 18 Nov 2026 or 3 - 5 Business Days"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1 text-[11px] text-[#E8D5C8]/80 sm:col-span-2">
                  <span>Internal notes</span>
                  <textarea
                    value={form.notes}
                    maxLength={2000}
                    rows={2}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadInvoicePDF(selectedOrder)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2B211C] border border-[#B8924A]/40 text-xs font-semibold text-[#E8D5C8] hover:bg-[#3C2F28] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#B8924A]" />
                    <span>Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendWhatsAppUpdate(selectedOrder)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366]/20 border border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/30 text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeOrder}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#E8D5C8]/80 hover:text-white"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={busyId === selectedOrder.id}
                    className="px-4 py-2 rounded-xl bg-[#B8924A] text-[#1B1512] font-semibold text-xs hover:bg-[#997334] transition-colors disabled:opacity-60"
                  >
                    {busyId === selectedOrder.id ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
