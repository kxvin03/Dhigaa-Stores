'use client';

/* eslint-disable @next/next/no-img-element -- thumbnails may come from any host the admin pasted */
import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Plus,
  Search,
  Upload,
  Download,
  Edit,
  Trash2,
  Sparkles,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/catalog';
import ProductEditor, { type AdminCategory } from '@/components/admin/ProductEditor';

type Status = { kind: 'success' | 'error'; text: string } | null;

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  // undefined = closed, null = creating a new product, object = editing that product
  const [editing, setEditing] = useState<any | null | undefined>(undefined);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const flash = (kind: 'success' | 'error', text: string) => {
    setStatus({ kind, text });
    setTimeout(() => setStatus((s) => (s?.text === text ? null : s)), 4000);
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/products', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not load products');
      setProducts(data.products || []);
      setCategories(data.categories || []);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSaved = (saved: any, created: boolean) => {
    setEditing(undefined);
    flash('success', created ? `"${saved.name}" created` : `"${saved.name}" saved`);
    fetchProducts(); // also refreshes categories, in case a new one was typed
  };

  const togglePublished = async (p: any) => {
    setBusyId(p.id);
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !p.isPublished }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update visibility');
      setProducts((prev) => prev.map((x) => (x.id === p.id ? data.product : x)));
      flash('success', data.product.isPublished ? `"${p.name}" is now visible` : `"${p.name}" is now hidden`);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setBusyId(null);
    }
  };

  const deleteProduct = async (p: any) => {
    if (!confirm(`Delete "${p.name}" permanently? This cannot be undone.\n\nTip: use Hide instead if you may sell it again.`)) return;
    setBusyId(p.id);
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not delete the product');
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
      flash('success', `"${p.name}" deleted`);
    } catch (e: any) {
      flash('error', e.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkImportCSV = async () => {
    if (!confirm('Re-import all products from /assets/products.csv? Existing SKUs will be synchronized.')) return;
    try {
      setStatus({ kind: 'success', text: 'Syncing products from CSV...' });
      const res = await fetch('/api/admin/bulk-import', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        flash('success', `Successfully imported ${data.count} items from products.csv`);
        fetchProducts();
      } else {
        flash('error', 'CSV import failed');
      }
    } catch (e) {
      console.error(e);
      flash('error', 'CSV import failed');
    }
  };

  const categoryTabs = useMemo(() => {
    const names = new Set<string>(categories.map((c) => c.name));
    return ['ALL', ...Array.from(names)];
  }, [categories]);

  const filteredProducts = products.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.fabric && p.fabric.toLowerCase().includes(q));
    const matchesCat = categoryFilter === 'ALL' || p.category?.name === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const hiddenCount = products.filter((p) => !p.isPublished).length;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-[#B8924A]" />
            <span>Catalogue & Inventory Management</span>
          </h2>
          <p className="text-xs text-[#E8D5C8]/80 mt-1">
            {products.length} creations in catalogue
            {hiddenCount > 0 && <> &bull; {hiddenCount} hidden from store</>} &bull; Click a row to edit
            everything: price, stock, photos, details
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleBulkImportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2B211C] border border-[#B8924A]/40 text-xs font-semibold text-[#E8D5C8] hover:bg-[#3C2F28] transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[#B8924A]" />
            <span>Import products.csv</span>
          </button>

          <a
            href="/assets/products.csv"
            download="dhigaa_products_export.csv"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2B211C] border border-[#B8924A]/40 text-xs font-semibold text-[#E8D5C8] hover:bg-[#3C2F28] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#B8924A]" />
            <span>Export CSV</span>
          </a>

          <button
            onClick={() => setEditing(null)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B8924A] text-[#1B1512] font-semibold text-xs hover:bg-[#997334] transition-colors shadow-gold-glow disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Creation</span>
          </button>
        </div>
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

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8924A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU or fabric..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#140D0B] border border-[#B8924A]/30 text-xs text-[#F5EEE2] focus:outline-none focus:border-[#B8924A]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {categoryTabs.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#B8924A] text-[#1B1512]'
                  : 'bg-[#140D0B] text-[#E8D5C8]/80 hover:text-white border border-[#B8924A]/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Table */}
      <div className="rounded-2xl bg-[#1E1714] border border-[#B8924A]/25 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#140D0B] text-[#E8D5C8]/70 border-b border-[#B8924A]/20 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Creation</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Fabric / Weave</th>
                <th className="py-3.5 px-4">Price</th>
                <th className="py-3.5 px-4">Stock</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B8924A]/15 text-[#F5EEE2]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#E8D5C8]/60">
                    Loading atelier creations...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#E8D5C8]/60">
                    No creations found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const img = p.images?.[0]?.url || FALLBACK_PRODUCT_IMAGE;
                  const busy = busyId === p.id;

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setEditing(p)}
                      className={`cursor-pointer hover:bg-[#251D19] transition-colors ${
                        p.isPublished ? '' : 'opacity-60'
                      } ${busy ? 'pointer-events-none opacity-40' : ''}`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-14 rounded-lg overflow-hidden shrink-0 border border-[#B8924A]/30 bg-[#140D0B]">
                            <img src={img} alt={p.name} className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <div className="font-semibold text-white line-clamp-1">{p.name}</div>
                            <div className="text-[10px] text-[#B8924A] font-mono mt-0.5">{p.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#E8D5C8] font-medium">{p.category?.name}</td>
                      <td className="py-3 px-4 text-[#E8D5C8]/80">
                        <div>{p.fabric}</div>
                        {p.zariType && <div className="text-[10px] text-[#B8924A]">{p.zariType}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-white">{formatINR(p.price)}</div>
                        {p.compareAtPrice > p.price && (
                          <div className="text-[10px] text-[#E8D5C8]/50 line-through">{formatINR(p.compareAtPrice)}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.stock <= 2
                              ? 'bg-red-950/60 text-red-400 border border-red-500/40'
                              : p.stock <= 5
                              ? 'bg-amber-950/60 text-amber-400 border border-amber-500/40'
                              : 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/40'
                          }`}
                        >
                          {p.stock} units
                        </span>
                        {p.variants?.length > 0 && (
                          <div className="text-[10px] text-[#E8D5C8]/50 mt-1">{p.variants.length} variants</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {p.isPublished ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            <span>Published</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] text-gray-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
                            <span>Hidden</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setEditing(p)}
                            className="p-1.5 rounded hover:bg-[#B8924A]/20 text-[#B8924A]"
                            title="Edit everything"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => togglePublished(p)}
                            className="p-1.5 rounded hover:bg-[#B8924A]/20 text-[#E8D5C8]"
                            title={p.isPublished ? 'Hide from store' : 'Show on store'}
                          >
                            {p.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          {p.isPublished && (
                            <a
                              href={`/products/${p.slug}`}
                              target="_blank"
                              className="p-1.5 rounded hover:bg-[#B8924A]/20 text-[#B8924A]"
                              title="Preview on store"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => deleteProduct(p)}
                            className="p-1.5 rounded hover:bg-red-500/20 text-red-400"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {editing !== undefined && (
        <ProductEditor
          key={editing?.id ?? 'new'}
          product={editing}
          categories={categories}
          onClose={() => setEditing(undefined)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
