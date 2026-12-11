'use client';

/* eslint-disable @next/next/no-img-element -- admin previews show arbitrary pasted/uploaded URLs */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Upload,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Link2,
  Loader2,
  AlertCircle,
  ImagePlus,
  Sparkles,
  Pin,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { appliesTo, formatValue, type AttributeDef } from '@/lib/attributes';
import { RULE_LABELS, splitAttributeRule, type HomeCollectionData } from '@/lib/homeCollections';
import { slugify } from '@/lib/catalog';
import { inputCls, labelCls, Section, adminFetch } from './ui';

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
}

interface ImageRow {
  url: string;
  altText: string;
  mediaType: string;
}

interface VariantRow {
  key: string;
  id?: string;
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  stock: string;
  priceDelta: string;
  imageUrl: string;
}

const TEXT_FIELDS = [
  'name',
  'slug',
  'sku',
  'category',
  'description',
  'price',
  'compareAtPrice',
  'costPrice',
  'stock',
  'fabric',
  'zariType',
  'borderType',
  'palluDetails',
  'weaveType',
  'occasion',
  'color',
  'colorHex',
  'careInstructions',
  'deliveryEstimate',
  'rating',
  'reviewCount',
] as const;

const FLAG_FIELDS = [
  { key: 'isPublished', label: 'Visible on store', hint: 'Turn off to hide without deleting' },
  { key: 'isFeatured', label: 'Featured', hint: 'Shown in featured sections' },
  { key: 'isBestSeller', label: 'Best seller', hint: 'Shows the best seller badge' },
  { key: 'isFestivalSpecial', label: 'Festival special', hint: 'Shown in festival picks' },
] as const;

type TextField = (typeof TEXT_FIELDS)[number];
type FlagField = (typeof FLAG_FIELDS)[number]['key'];
type FormState = Record<TextField, string> & Record<FlagField, boolean>;

interface SetupBadge {
  id: string;
  label: string;
  bgColor: string;
  textColor: string;
}

type SetupCollection = Omit<HomeCollectionData, 'productIds'> & { pickedCount: number };

interface CatalogSetup {
  attributes: AttributeDef[];
  badges: SetupBadge[];
  collections: SetupCollection[];
}

/** Editor value per parameter: text for most types, a list for multiple choice, 'true'/'false'/'' for Yes/No. */
type ParamValue = string | string[];

function initialParamValues(p: any | null): Record<string, ParamValue> {
  let raw: Record<string, unknown> = {};
  try {
    raw = p?.attributesJson ? JSON.parse(p.attributesJson) : {};
  } catch {
    raw = {};
  }
  const out: Record<string, ParamValue> = {};
  for (const [k, v] of Object.entries(raw)) out[k] = Array.isArray(v) ? v.map(String) : String(v);
  return out;
}

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
const newKey = () => Math.random().toString(36).slice(2);

function toForm(p: any | null, defaultCategory: string): FormState {
  if (!p) {
    return {
      name: '',
      slug: '',
      sku: '',
      category: defaultCategory,
      description: '',
      price: '',
      compareAtPrice: '',
      costPrice: '',
      stock: '10',
      fabric: '',
      zariType: '',
      borderType: '',
      palluDetails: '',
      weaveType: '',
      occasion: '',
      color: '',
      colorHex: '#8B1E2E',
      careInstructions: '',
      deliveryEstimate: 'Same-day in Erode, 3-5 days across India',
      rating: '4.9',
      reviewCount: '0',
      isPublished: true,
      isFeatured: false,
      isBestSeller: false,
      isFestivalSpecial: false,
    };
  }
  const form = {} as FormState;
  for (const f of TEXT_FIELDS) form[f] = str(p[f]);
  form.category = typeof p.category === 'object' ? str(p.category?.name) : str(p.category);
  for (const { key } of FLAG_FIELDS) form[key] = Boolean(p[key]);
  return form;
}

/** Downscales large photos in the browser so uploads stay small and fast. */
async function compressImage(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const MAX_SIDE = 2000;
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.88));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' });
  } catch {
    return file;
  }
}


export default function ProductEditor({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: any | null;
  categories: AdminCategory[];
  onClose: () => void;
  onSaved: (product: any, created: boolean) => void;
}) {
  const isNew = !product;
  const [form, setForm] = useState<FormState>(() => toForm(product, categories[0]?.name ?? 'Sarees'));
  const [images, setImages] = useState<ImageRow[]>(() =>
    (product?.images ?? []).map((m: any) => ({
      url: m.url,
      altText: str(m.altText),
      mediaType: m.mediaType || 'IMAGE',
    }))
  );
  const [variants, setVariants] = useState<VariantRow[]>(() =>
    (product?.variants ?? []).map((v: any) => ({
      key: v.id,
      id: v.id,
      size: str(v.size),
      color: str(v.color),
      colorHex: str(v.colorHex),
      sku: str(v.sku),
      stock: str(v.stock),
      priceDelta: str(v.priceDelta),
      imageUrl: str(v.imageUrl),
    }))
  );
  const [setup, setSetup] = useState<CatalogSetup | null>(null);
  const [setupError, setSetupError] = useState('');
  const [params, setParams] = useState<Record<string, ParamValue>>(() => initialParamValues(product));
  const [badgeId, setBadgeId] = useState<string>(product?.badgeId ?? '');
  // Homepage rows the product is hand-picked into: collectionId -> position ('' = keep place / add at end).
  const [rows, setRows] = useState<Record<string, string>>(() =>
    Object.fromEntries((product?.homeCollectionItems ?? []).map((i: any) => [i.collectionId, String(i.position)]))
  );
  const [urlToAdd, setUrlToAdd] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const set = (key: TextField, value: string) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    adminFetch<CatalogSetup>('/api/admin/catalog-setup')
      .then(setSetup)
      .catch((e) => setSetupError(e.message));
  }, []);

  // The category typed in the form, resolved to an existing category (new categories have no id yet).
  const category = useMemo(
    () => categories.find((c) => c.name.toLowerCase() === form.category.trim().toLowerCase()) ?? null,
    [categories, form.category]
  );
  const categorySlug = category?.slug ?? slugify(form.category);
  const customParams = (setup?.attributes ?? []).filter((a) => !a.isBuiltIn && appliesTo(a, category?.id));

  const paramValue = (def: AttributeDef): unknown => {
    if (def.isBuiltIn) return (form as Record<string, unknown>)[def.key];
    const v = params[def.key];
    if (def.type === 'BOOLEAN') return v === 'true' ? true : v === 'false' ? false : null;
    return v;
  };
  // What the storefront card will show under the name (max two parameters).
  const cardSpecText = (setup?.attributes ?? [])
    .filter((a) => a.showOnCard && appliesTo(a, category?.id))
    .map((a) => {
      const v = paramValue(a);
      if (a.type === 'BOOLEAN') return v === true ? a.label : null;
      return formatValue(a, v);
    })
    .filter(Boolean)
    .slice(0, 2)
    .join(' · ');
  const selectedBadge = setup?.badges.find((b) => b.id === badgeId) ?? null;

  /** Why a product would also show in a row without being hand-picked. */
  const autoReason = (c: SetupCollection): string | null => {
    switch (c.rule) {
      case 'NEWEST':
        return `Fills with the newest products, so it shows here while it is among the ${c.maxItems} newest`;
      case 'BESTSELLER':
        return form.isBestSeller ? 'Shows here automatically because it is marked Best seller' : null;
      case 'FEATURED':
        return form.isFeatured ? 'Shows here automatically because it is marked Featured' : null;
      case 'FESTIVAL':
        return form.isFestivalSpecial ? 'Shows here automatically because it is marked Festival special' : null;
      case 'CATEGORY':
        return c.ruleValue === categorySlug ? `Shows here automatically because it is in ${form.category}` : null;
      case 'ATTRIBUTE': {
        const attr = splitAttributeRule(c.ruleValue);
        const v = attr ? params[attr.key] : undefined;
        const has = Array.isArray(v) ? v.includes(attr!.value) : v === attr?.value || (v === 'true' && attr?.value === 'Yes');
        return has ? `Shows here automatically because of its ${attr!.key} value` : null;
      }
      default:
        return null;
    }
  };

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      // One request per photo keeps each request small.
      for (const original of files) {
        const fd = new FormData();
        fd.append('files', await compressImage(original));
        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Could not upload ${original.name}`);
        setImages((prev) => [
          ...prev,
          ...data.files.map((f: { url: string }) => ({ url: f.url, altText: '', mediaType: 'IMAGE' })),
        ]);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const addImageUrl = () => {
    const url = urlToAdd.trim();
    if (!/^https?:\/\//i.test(url)) {
      setError('Photo links must start with http:// or https://');
      return;
    }
    setImages((prev) => [...prev, { url, altText: '', mediaType: 'IMAGE' }]);
    setUrlToAdd('');
    setError('');
  };

  const moveImage = (index: number, delta: number) => {
    setImages((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const updateVariant = (key: string, field: keyof VariantRow, value: string) =>
    setVariants((prev) => prev.map((v) => (v.key === key ? { ...v, [field]: value } : v)));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        ...form,
        images: images.map(({ url, altText, mediaType }) => ({ url, altText, mediaType })),
        variants: variants.map(({ key: _key, ...v }) => v),
      };
      // Only sent once the parameter and row lists have loaded, so a failed load never wipes them.
      if (setup) {
        payload.attributes = params;
        payload.badgeId = badgeId || null;
        payload.collections = Object.entries(rows).map(([collectionId, position]) => ({
          collectionId,
          position: position.trim() ? Number(position) : null,
        }));
      }
      const res = await fetch(isNew ? '/api/admin/products' : `/api/admin/products/${product.id}`, {
        method: isNew ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save the product');
      onSaved(data.product, isNew);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const price = Number(form.price);
  const compareAt = Number(form.compareAtPrice);
  const cost = Number(form.costPrice);
  const discount = price > 0 && compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : null;
  const margin = price > 0 && cost > 0 ? price - cost : null;
  const variantStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSave}
        className="w-full max-w-4xl bg-[#1E1714] border border-[#B8924A] rounded-3xl shadow-2xl max-h-[92vh] flex flex-col text-xs"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#B8924A]/30">
          <div>
            <h3 className="font-serif text-lg font-bold text-white">
              {isNew ? 'Add New Creation' : 'Edit Creation'}
            </h3>
            {!isNew && <p className="text-[10px] text-[#B8924A] font-mono mt-0.5">{product.sku}</p>}
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-7">
          {/* Photos */}
          <Section title={`Photos (${images.length})`}>
            <p className="text-[#E8D5C8]/60">The first photo is the cover image. Use the arrows to reorder.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {images.map((img, i) => (
                <div
                  key={`${img.url}-${i}`}
                  className={`rounded-xl overflow-hidden bg-[#140D0B] border ${
                    i === 0 ? 'border-[#B8924A]' : 'border-[#B8924A]/25'
                  }`}
                >
                  <div className="relative aspect-[3/4]">
                    <img src={img.url} alt={img.altText || form.name} className="w-full h-full object-cover" />
                    {i === 0 && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#B8924A] text-[#140D0B] text-[9px] font-bold">
                        COVER
                      </span>
                    )}
                    <div className="absolute bottom-0 inset-x-0 flex justify-between bg-black/60 p-1">
                      <button
                        type="button"
                        onClick={() => moveImage(i, -1)}
                        disabled={i === 0}
                        className="p-1 rounded text-white disabled:opacity-30 hover:bg-white/10"
                        aria-label="Move earlier"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                        className="p-1 rounded text-red-400 hover:bg-red-500/20"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(i, 1)}
                        disabled={i === images.length - 1}
                        className="p-1 rounded text-white disabled:opacity-30 hover:bg-white/10"
                        aria-label="Move later"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    value={img.altText}
                    onChange={(e) =>
                      setImages((prev) => prev.map((m, j) => (j === i ? { ...m, altText: e.target.value } : m)))
                    }
                    placeholder="Alt text"
                    className="w-full px-2 py-1.5 bg-transparent text-[10px] text-[#F5EEE2] placeholder:text-[#E8D5C8]/30 focus:outline-none"
                  />
                </div>
              ))}

              {/* Upload tile */}
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  uploadFiles(e.dataTransfer.files);
                }}
                disabled={uploading}
                className={`aspect-[3/4] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-[#E8D5C8]/70 transition-colors ${
                  dragOver ? 'border-[#B8924A] bg-[#B8924A]/10' : 'border-[#B8924A]/40 hover:border-[#B8924A]'
                }`}
              >
                {uploading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[#B8924A]" />
                ) : (
                  <ImagePlus className="w-6 h-6 text-[#B8924A]" />
                )}
                <span className="text-[10px] text-center px-2">
                  {uploading ? 'Uploading…' : 'Upload or drop photos'}
                </span>
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                multiple
                hidden
                onChange={(e) => e.target.files && uploadFiles(e.target.files)}
              />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#B8924A]" />
                <input
                  type="url"
                  value={urlToAdd}
                  onChange={(e) => setUrlToAdd(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addImageUrl();
                    }
                  }}
                  placeholder="…or paste a photo link (https://…)"
                  className={`${inputCls} pl-9`}
                />
              </div>
              <button
                type="button"
                onClick={addImageUrl}
                disabled={!urlToAdd.trim()}
                className="px-3 rounded-lg bg-[#2B211C] border border-[#B8924A]/40 text-[#E8D5C8] font-semibold disabled:opacity-40"
              >
                Add link
              </button>
            </div>
          </Section>

          {/* Basics */}
          <Section title="Basic details">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className={labelCls}>Product name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="e.g. Aadya Royal Crimson Kanchipuram Silk"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Category *</label>
                <input
                  required
                  list="admin-category-options"
                  value={form.category}
                  onChange={(e) => set('category', e.target.value)}
                  placeholder="Pick or type a new category"
                  className={inputCls}
                />
                <datalist id="admin-category-options">
                  {categories.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className={labelCls}>SKU</label>
                <input
                  value={form.sku}
                  onChange={(e) => set('sku', e.target.value)}
                  placeholder={isNew ? 'Auto-generated if empty' : ''}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>URL slug</label>
                <div className="flex items-center gap-1">
                  <span className="text-[#E8D5C8]/50 whitespace-nowrap">/products/</span>
                  <input
                    value={form.slug}
                    onChange={(e) => set('slug', e.target.value)}
                    placeholder={isNew ? 'Auto-generated from the name' : ''}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                {!isNew && form.slug !== product.slug && (
                  <p className="mt-1 text-amber-400">Changing the slug changes the product link; old links will stop working.</p>
                )}
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>Description</label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </Section>

          {/* Pricing & stock */}
          <Section title="Price & stock">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>Selling price (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={form.price}
                  onChange={(e) => set('price', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Original price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.compareAtPrice}
                  onChange={(e) => set('compareAtPrice', e.target.value)}
                  placeholder="Shown struck through"
                  className={inputCls}
                />
                {discount !== null && <p className="mt-1 text-emerald-400">{discount}% off shown on store</p>}
              </div>
              <div>
                <label className={labelCls}>Cost price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.costPrice}
                  onChange={(e) => set('costPrice', e.target.value)}
                  placeholder="Private"
                  className={inputCls}
                />
                {margin !== null && (
                  <p className={`mt-1 ${margin >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    Margin {formatINR(margin)}
                  </p>
                )}
              </div>
              <div>
                <label className={labelCls}>Stock (units)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => set('stock', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </Section>

          {/* Visibility */}
          <Section title="Visibility & badges">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {FLAG_FIELDS.map(({ key, label, hint }) => (
                <label
                  key={key}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                    form[key] ? 'border-[#B8924A] bg-[#B8924A]/10' : 'border-[#B8924A]/25 bg-[#140D0B]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                    className="mt-0.5 accent-[#B8924A]"
                  />
                  <span>
                    <span className="block font-semibold text-white">{label}</span>
                    <span className="block text-[10px] text-[#E8D5C8]/60">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </Section>

          {/* Placement */}
          <Section
            title="Where this product appears"
            hint="Pick a card badge and hand-pick the product into homepage rows. Rows and badges are managed under Homepage Rows and Parameters & Badges."
          >
            {setupError && <p className="text-red-300">Couldn&apos;t load rows and badges: {setupError}</p>}
            {!setup && !setupError && (
              <p className="flex items-center gap-2 text-[#E8D5C8]/60">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading rows and badges…
              </p>
            )}
            {setup && (
              <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-5">
                <div className="space-y-4">
                  <div>
                    <label className={labelCls}>Card badge</label>
                    <select value={badgeId} onChange={(e) => setBadgeId(e.target.value)} className={inputCls}>
                      <option value="">No badge</option>
                      {setup.badges.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                    {setup.badges.length === 0 && (
                      <p className="mt-1 text-[#E8D5C8]/50">No badges yet: create them in Parameters &amp; Badges → Card badges.</p>
                    )}
                  </div>

                  <div>
                    <span className={labelCls}>Homepage rows</span>
                    <div className="rounded-xl border border-[#B8924A]/25 divide-y divide-[#B8924A]/15">
                      {setup.collections.map((c) => {
                        const picked = c.id in rows;
                        const reason = autoReason(c);
                        return (
                          <div key={c.id} className="flex flex-wrap items-center gap-3 p-3">
                            <label className="flex flex-1 min-w-[200px] items-start gap-2.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={picked}
                                onChange={(e) =>
                                  setRows((prev) => {
                                    const next = { ...prev };
                                    if (e.target.checked) next[c.id] = '';
                                    else delete next[c.id];
                                    return next;
                                  })
                                }
                                className="mt-0.5 accent-[#B8924A]"
                              />
                              <span>
                                <span className="flex items-center gap-1.5 font-semibold text-white">
                                  {c.title}
                                  {picked && <Pin className="w-3 h-3 text-[#B8924A]" aria-label="Hand-picked" />}
                                </span>
                                <span className="block text-[10px] text-[#E8D5C8]/55">
                                  {RULE_LABELS[c.rule]} · {c.pickedCount} hand-picked
                                </span>
                                {!picked && reason && (
                                  <span className="mt-0.5 flex items-center gap-1 text-[10px] text-emerald-400">
                                    <Sparkles className="w-3 h-3" /> {reason}
                                  </span>
                                )}
                              </span>
                            </label>
                            {picked && (
                              <label className="flex items-center gap-2 text-[#E8D5C8]/80">
                                Position
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={rows[c.id]}
                                  onChange={(e) => setRows((prev) => ({ ...prev, [c.id]: e.target.value }))}
                                  placeholder="End"
                                  className={`${inputCls} w-20`}
                                  aria-label={`Position in ${c.title}`}
                                />
                              </label>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-1 text-[#E8D5C8]/50">
                      Hand-picked products show first, in position order (1 = first card). Leave the position empty to keep
                      its place, or to add it at the end.
                    </p>
                  </div>
                </div>

                {/* Live card preview */}
                <div>
                  <span className={labelCls}>Card preview</span>
                  <div className="rounded-xl overflow-hidden bg-[#F7F3EE] text-[#2B211C]">
                    <div className="relative aspect-[3/4] bg-[#E8DED3]">
                      {images[0] && <img src={images[0].url} alt="" className="w-full h-full object-cover object-top" />}
                      <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
                        {selectedBadge && (
                          <span
                            className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                            style={{ backgroundColor: selectedBadge.bgColor, color: selectedBadge.textColor }}
                          >
                            {selectedBadge.label}
                          </span>
                        )}
                        {discount !== null && (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#8B1E2E] text-white">
                            Sale
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-2.5 space-y-1">
                      <p className="text-[11px] leading-snug line-clamp-2">{form.name || 'Product name'}</p>
                      {cardSpecText && <p className="text-[10px] text-[#6A5446] line-clamp-1">{cardSpecText}</p>}
                      <p className="text-[11px] font-semibold">{price > 0 ? formatINR(price) : '₹—'}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Section>

          {/* Fabric */}
          <Section title="Fabric & weave">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  ['fabric', 'Fabric', 'Pure Kanchipuram Silk'],
                  ['zariType', 'Zari', 'Pure Gold Tested Zari'],
                  ['borderType', 'Border', 'Korvai Temple Border'],
                  ['palluDetails', 'Pallu', 'Peacock & floral brocade'],
                  ['weaveType', 'Weave', 'Handloom Double Warp'],
                  ['occasion', 'Occasion', 'Bridal, Wedding, Festive'],
                ] as const
              ).map(([key, label, placeholder]) => (
                <div key={key}>
                  <label className={labelCls}>{label}</label>
                  <input
                    value={form[key]}
                    onChange={(e) => set(key, e.target.value)}
                    placeholder={placeholder}
                    className={inputCls}
                  />
                </div>
              ))}
              <div>
                <label className={labelCls}>Colour name</label>
                <input
                  value={form.color}
                  onChange={(e) => set('color', e.target.value)}
                  placeholder="Crimson Red"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Colour swatch</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(form.colorHex) ? form.colorHex : '#000000'}
                    onChange={(e) => set('colorHex', e.target.value)}
                    className="h-[34px] w-12 rounded-lg bg-[#140D0B] border border-[#B8924A]/40 cursor-pointer"
                  />
                  <input
                    value={form.colorHex}
                    onChange={(e) => set('colorHex', e.target.value)}
                    placeholder="#8B1E2E"
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Care instructions</label>
                <input
                  value={form.careInstructions}
                  onChange={(e) => set('careInstructions', e.target.value)}
                  placeholder="Dry clean only"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Delivery estimate</label>
                <input
                  value={form.deliveryEstimate}
                  onChange={(e) => set('deliveryEstimate', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </Section>

          {/* Custom parameters */}
          {setup && (
            <Section
              title={`Product parameters (${customParams.length})`}
              hint={
                customParams.length === 0
                  ? 'No extra parameters apply to this category. Add them in Parameters & Badges.'
                  : 'Extra details defined in Parameters & Badges. Fields marked * are required for this category.'
              }
            >
              {customParams.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {customParams.map((def) => (
                    <ParamField
                      key={def.key}
                      def={def}
                      value={params[def.key] ?? (def.type === 'MULTISELECT' ? [] : '')}
                      onChange={(v) => setParams((prev) => ({ ...prev, [def.key]: v }))}
                    />
                  ))}
                </div>
              )}
            </Section>
          )}

          {/* Variants */}
          <Section title={`Variants / options (${variants.length})`}>
            <p className="text-[#E8D5C8]/60">
              Sizes or options a customer can choose (e.g. &ldquo;Blouse 38&rdquo;). Price change is added to the
              selling price; use a negative number for cheaper options.
              {variants.length > 0 && <> Total variant stock: {variantStock} units.</>}
            </p>
            {variants.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-[#B8924A]/25">
                <table className="w-full min-w-[720px]">
                  <thead className="bg-[#140D0B] text-[10px] uppercase tracking-wider text-[#E8D5C8]/60">
                    <tr>
                      <th className="text-left p-2">Size / option</th>
                      <th className="text-left p-2">Colour</th>
                      <th className="text-left p-2 w-24">Swatch</th>
                      <th className="text-left p-2">SKU</th>
                      <th className="text-left p-2 w-20">Stock</th>
                      <th className="text-left p-2 w-24">Price ± ₹</th>
                      <th className="p-2 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#B8924A]/15">
                    {variants.map((v) => (
                      <tr key={v.key}>
                        <td className="p-1.5">
                          <input value={v.size} onChange={(e) => updateVariant(v.key, 'size', e.target.value)} className={inputCls} />
                        </td>
                        <td className="p-1.5">
                          <input value={v.color} onChange={(e) => updateVariant(v.key, 'color', e.target.value)} className={inputCls} />
                        </td>
                        <td className="p-1.5">
                          <input
                            value={v.colorHex}
                            onChange={(e) => updateVariant(v.key, 'colorHex', e.target.value)}
                            placeholder="#000000"
                            className={`${inputCls} font-mono`}
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            value={v.sku}
                            onChange={(e) => updateVariant(v.key, 'sku', e.target.value)}
                            placeholder="Auto"
                            className={`${inputCls} font-mono`}
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            value={v.stock}
                            onChange={(e) => updateVariant(v.key, 'stock', e.target.value)}
                            className={inputCls}
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            step="any"
                            value={v.priceDelta}
                            onChange={(e) => updateVariant(v.key, 'priceDelta', e.target.value)}
                            className={inputCls}
                          />
                        </td>
                        <td className="p-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => setVariants((prev) => prev.filter((x) => x.key !== v.key))}
                            className="p-1.5 rounded text-red-400 hover:bg-red-500/20"
                            aria-label="Remove variant"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                setVariants((prev) => [
                  ...prev,
                  { key: newKey(), size: '', color: '', colorHex: '', sku: '', stock: '5', priceDelta: '0', imageUrl: '' },
                ])
              }
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2B211C] border border-[#B8924A]/40 text-[#E8D5C8] font-semibold hover:bg-[#3C2F28]"
            >
              <Plus className="w-3.5 h-3.5 text-[#B8924A]" />
              Add variant
            </button>
          </Section>

          {/* Ratings */}
          <Section title="Rating shown on store">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>Rating (0–5)</label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={form.rating}
                  onChange={(e) => set('rating', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Review count</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.reviewCount}
                  onChange={(e) => set('reviewCount', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </Section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#B8924A]/30 space-y-3">
          {error && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/50 text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-800 text-gray-300 font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#B8924A] text-[#140D0B] font-bold hover:bg-[#997334] disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              {isNew ? 'Create product' : 'Save changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/** One input for an admin-defined parameter, shaped by its type. */
function ParamField({ def, value, onChange }: { def: AttributeDef; value: ParamValue; onChange: (v: ParamValue) => void }) {
  const label = (
    <label className={labelCls}>
      {def.label}
      {def.required && ' *'}
      {def.unit && <span className="font-normal text-[#E8D5C8]/50"> ({def.unit})</span>}
    </label>
  );
  const text = Array.isArray(value) ? '' : value;

  switch (def.type) {
    case 'NUMBER':
      return (
        <div>
          {label}
          <input type="number" step="any" required={def.required} value={text} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        </div>
      );
    case 'SELECT':
      return (
        <div>
          {label}
          <select required={def.required} value={text} onChange={(e) => onChange(e.target.value)} className={inputCls}>
            <option value="">—</option>
            {def.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
      );
    case 'BOOLEAN':
      return (
        <div>
          {label}
          <div className="flex gap-2">
            {[
              ['true', 'Yes'],
              ['false', 'No'],
              ...(def.required ? [] : [['', 'Not set']]),
            ].map(([v, l]) => (
              <button
                key={v}
                type="button"
                onClick={() => onChange(v)}
                aria-pressed={text === v}
                className={`flex-1 px-3 py-2 rounded-lg border font-semibold transition-colors ${
                  text === v ? 'border-[#B8924A] bg-[#B8924A]/15 text-white' : 'border-[#B8924A]/30 text-[#E8D5C8]/70 hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      );
    case 'MULTISELECT': {
      const list = Array.isArray(value) ? value : [];
      return (
        <div className="md:col-span-2">
          {label}
          <div className="flex flex-wrap gap-2">
            {def.options.map((o) => {
              const on = list.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange(on ? list.filter((x) => x !== o) : [...list, o])}
                  className={`px-3 py-1.5 rounded-full border font-semibold transition-colors ${
                    on ? 'border-[#B8924A] bg-[#B8924A] text-[#140D0B]' : 'border-[#B8924A]/30 text-[#E8D5C8]/80 hover:text-white'
                  }`}
                >
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    default:
      return (
        <div>
          {label}
          <input required={def.required} value={text} maxLength={300} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        </div>
      );
  }
}
