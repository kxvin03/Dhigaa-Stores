'use client';

/* eslint-disable @next/next/no-img-element -- admin thumbnails show arbitrary uploaded URLs */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Pin, Plus, Rows3, Search, Trash2, X } from 'lucide-react';
import type { AttributeDef } from '@/lib/attributes';
import {
  COLLECTION_RULES,
  RULE_LABELS,
  ruleSummary,
  splitAttributeRule,
  type CollectionRule,
  type HomeCollectionData,
} from '@/lib/homeCollections';
import { formatINR } from '@/lib/currency';
import {
  Button,
  Card,
  Chip,
  ErrorNote,
  Modal,
  PageHeader,
  Section,
  SuccessNote,
  adminFetch,
  inputCls,
  labelCls,
} from '@/components/admin/ui';
import { AdminLoading } from '@/components/admin/AdminStatus';

interface Row extends HomeCollectionData {
  visible: boolean;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface PickerProduct {
  id: string;
  name: string;
  sku: string;
  price: number;
  isPublished: boolean;
  category: string;
  image: string | null;
}

interface RowsData {
  collections: Row[];
  categories: Category[];
  attributes: AttributeDef[];
  products: PickerProduct[];
}

export default function HomepageRowsPage() {
  const [data, setData] = useState<RowsData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await adminFetch<RowsData>('/api/admin/collections'));
    } catch (e: any) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const categoryName = useCallback(
    (slug: string) => data?.categories.find((c) => c.slug === slug)?.name,
    [data]
  );

  if (!data) {
    return (
      <div className="space-y-6">
        <Header onNew={() => {}} />
        <AdminLoading error={loadError} />
      </div>
    );
  }

  const toggleVisible = async (row: Row) => {
    setError('');
    setData({ ...data, collections: data.collections.map((c) => (c.id === row.id ? { ...c, visible: !row.visible } : c)) });
    try {
      await adminFetch(`/api/admin/collections/${row.id}`, { method: 'PATCH', json: { visible: !row.visible } });
    } catch (e: any) {
      setError(e.message);
      load();
    }
  };

  const remove = async (row: Row) => {
    if (!window.confirm(`Delete the row "${row.title}"? Products are not deleted; the row disappears from the homepage.`)) return;
    setError('');
    try {
      await adminFetch(`/api/admin/collections/${row.id}`, { method: 'DELETE' });
      setMessage(`Deleted "${row.title}".`);
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <Header onNew={() => setEditing('new')} />
      <SuccessNote>{message}</SuccessNote>
      <ErrorNote>{error}</ErrorNote>

      <div className="space-y-3">
        {data.collections.map((row) => (
          <Card key={row.id} className={`flex flex-col md:flex-row md:items-center gap-4 ${row.visible ? '' : 'opacity-60'}`}>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-base font-bold text-white">{row.title}</h3>
                {row.visible ? <Chip tone="green">On homepage</Chip> : <Chip tone="gray">Hidden</Chip>}
              </div>
              {row.subtitle && <p className="text-xs text-[#E8D5C8]/70 mt-0.5">{row.subtitle}</p>}
              <div className="flex flex-wrap gap-2 mt-2">
                <Chip>{ruleSummary(row, categoryName)}</Chip>
                <Chip tone="gray">
                  <Pin className="w-3 h-3" /> {row.productIds.length} hand-picked
                </Chip>
                <Chip tone="gray">Shows up to {row.maxItems}</Chip>
              </div>
              <PickedStrip ids={row.productIds} products={data.products} />
            </div>
            <div className="flex flex-wrap gap-2 md:justify-end">
              <Button onClick={() => toggleVisible(row)}>
                {row.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {row.visible ? 'Hide' : 'Show'}
              </Button>
              <Button onClick={() => setEditing(row)}>
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
              <Button variant="danger" onClick={() => remove(row)} aria-label={`Delete ${row.title}`}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <p className="text-xs text-[#E8D5C8]/55">
        Rows are listed in homepage order. To move a row up or down among the other homepage sections, use{' '}
        <Link href="/admin/cms" className="text-[#B8924A] underline">
          Visual CMS Builder
        </Link>
        . You can also hand-pick a product into rows from its product editor (Products &amp; Stock → Edit).
      </p>

      {editing && (
        <RowEditor
          row={editing === 'new' ? null : editing}
          data={data}
          onClose={() => setEditing(null)}
          onSaved={(title, created) => {
            setEditing(null);
            setMessage(created ? `Created "${title}" and added it to the homepage.` : `Saved "${title}".`);
            load();
          }}
        />
      )}
    </div>
  );
}

function Header({ onNew }: { onNew: () => void }) {
  return (
    <PageHeader
      icon={Rows3}
      title="Homepage Rows"
      description="Product rows on the homepage. Each row shows its hand-picked products first, then fills up automatically by its rule (newest, best sellers, a category, a parameter value…)."
      action={
        <Button variant="primary" onClick={onNew}>
          <Plus className="w-3.5 h-3.5" /> New row
        </Button>
      }
    />
  );
}

function PickedStrip({ ids, products }: { ids: string[]; products: PickerProduct[] }) {
  if (ids.length === 0) return null;
  const byId = new Map(products.map((p) => [p.id, p]));
  return (
    <div className="flex gap-1.5 mt-3 overflow-x-auto">
      {ids.slice(0, 10).map((id, i) => {
        const p = byId.get(id);
        return (
          <div key={id} className="relative w-10 h-12 shrink-0 rounded-md overflow-hidden bg-[#140D0B] border border-[#B8924A]/25" title={p?.name}>
            {p?.image && <img src={p.image} alt="" className="w-full h-full object-cover" />}
            <span className="absolute bottom-0 right-0 px-1 bg-black/70 text-[9px] text-white">{i + 1}</span>
          </div>
        );
      })}
      {ids.length > 10 && <span className="self-center text-[10px] text-[#E8D5C8]/50">+{ids.length - 10}</span>}
    </div>
  );
}

function RowEditor({
  row,
  data,
  onClose,
  onSaved,
}: {
  row: Row | null;
  data: RowsData;
  onClose: () => void;
  onSaved: (title: string, created: boolean) => void;
}) {
  const [title, setTitle] = useState(row?.title ?? '');
  const [subtitle, setSubtitle] = useState(row?.subtitle ?? '');
  const [rule, setRule] = useState<CollectionRule>(row?.rule ?? 'MANUAL');
  const [categorySlug, setCategorySlug] = useState(row?.rule === 'CATEGORY' ? row.ruleValue ?? '' : '');
  const initialAttr = row?.rule === 'ATTRIBUTE' ? splitAttributeRule(row.ruleValue) : null;
  const [attrKey, setAttrKey] = useState(initialAttr?.key ?? '');
  const [attrValue, setAttrValue] = useState(initialAttr?.value ?? '');
  const [maxItems, setMaxItems] = useState(String(row?.maxItems ?? 8));
  const [viewAllHref, setViewAllHref] = useState(row?.viewAllHref ?? '');
  const [picked, setPicked] = useState<string[]>(row?.productIds ?? []);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Only parameters with fixed choices make sense as a row rule.
  const ruleAttributes = data.attributes.filter((a) => a.isActive && !a.isBuiltIn && ['SELECT', 'MULTISELECT', 'BOOLEAN'].includes(a.type));
  const selectedAttr = ruleAttributes.find((a) => a.key === attrKey);
  const attrChoices = selectedAttr ? (selectedAttr.type === 'BOOLEAN' ? ['Yes', 'No'] : selectedAttr.options) : [];

  const byId = useMemo(() => new Map(data.products.map((p) => [p.id, p])), [data.products]);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return data.products
      .filter((p) => !picked.includes(p.id) && `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, data.products, picked]);

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= picked.length) return;
    const next = [...picked];
    [next[index], next[target]] = [next[target], next[index]];
    setPicked(next);
  };

  const suggestedHref =
    rule === 'CATEGORY' && categorySlug
      ? `/collections/${categorySlug}`
      : rule === 'NEWEST'
        ? '/shop?sort=newest'
        : rule === 'BESTSELLER'
          ? '/shop?sort=bestseller'
          : rule === 'ATTRIBUTE' && attrKey && attrValue
            ? `/shop?p.${attrKey}=${encodeURIComponent(attrValue)}`
            : '';

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const json = {
        title,
        subtitle,
        rule,
        ruleValue: rule === 'CATEGORY' ? categorySlug : rule === 'ATTRIBUTE' ? `${attrKey}=${attrValue}` : null,
        maxItems: Number(maxItems),
        viewAllHref: viewAllHref.trim() || null,
      };
      if (rule === 'MANUAL' && picked.length === 0) throw new Error('A hand-picked row needs at least one product');
      const res = row
        ? await adminFetch<{ collection: HomeCollectionData }>(`/api/admin/collections/${row.id}`, { method: 'PATCH', json })
        : await adminFetch<{ collection: HomeCollectionData }>('/api/admin/collections', { method: 'POST', json });
      await adminFetch(`/api/admin/collections/${res.collection.id}/items`, { method: 'PUT', json: { productIds: picked } });
      onSaved(title.trim(), !row);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={row ? `Edit “${row.title}”` : 'New homepage row'}
      onClose={onClose}
      wide
      footer={
        <div className="space-y-3">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={save} disabled={!title.trim()}>
              {row ? 'Save row' : 'Create row'}
            </Button>
          </div>
        </div>
      }
    >
      <Section title="Row">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls} htmlFor="row-title">
              Title *
            </label>
            <input id="row-title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Diwali Picks" className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="row-subtitle">
              Subtitle <span className="font-normal text-[#E8D5C8]/50">(optional)</span>
            </label>
            <input id="row-subtitle" value={subtitle} maxLength={160} onChange={(e) => setSubtitle(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="row-max">
              Products shown
            </label>
            <input id="row-max" type="number" min="1" max="24" step="1" value={maxItems} onChange={(e) => setMaxItems(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="row-href">
              “View all” link <span className="font-normal text-[#E8D5C8]/50">(optional)</span>
            </label>
            <input id="row-href" value={viewAllHref} onChange={(e) => setViewAllHref(e.target.value)} placeholder={suggestedHref || '/shop'} className={inputCls} />
            {suggestedHref && !viewAllHref && (
              <button type="button" onClick={() => setViewAllHref(suggestedHref)} className="mt-1 text-[#B8924A] underline">
                Use {suggestedHref}
              </button>
            )}
          </div>
        </div>
      </Section>

      <Section title="Fill automatically with" hint="After the hand-picked products, the row fills up with products matching this rule.">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls} htmlFor="row-rule">
              Rule
            </label>
            <select id="row-rule" value={rule} onChange={(e) => setRule(e.target.value as CollectionRule)} className={inputCls}>
              {COLLECTION_RULES.map((r) => (
                <option key={r} value={r} disabled={r === 'ATTRIBUTE' && ruleAttributes.length === 0}>
                  {RULE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          {rule === 'CATEGORY' && (
            <div>
              <label className={labelCls} htmlFor="row-category">
                Category
              </label>
              <select id="row-category" value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} className={inputCls}>
                <option value="">Choose…</option>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {rule === 'ATTRIBUTE' && (
            <>
              <div>
                <label className={labelCls} htmlFor="row-attr">
                  Parameter
                </label>
                <select
                  id="row-attr"
                  value={attrKey}
                  onChange={(e) => {
                    setAttrKey(e.target.value);
                    setAttrValue('');
                  }}
                  className={inputCls}
                >
                  <option value="">Choose…</option>
                  {ruleAttributes.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls} htmlFor="row-attr-value">
                  Value
                </label>
                <select id="row-attr-value" value={attrValue} onChange={(e) => setAttrValue(e.target.value)} className={inputCls} disabled={!selectedAttr}>
                  <option value="">Choose…</option>
                  {attrChoices.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>
      </Section>

      <Section title={`Hand-picked products (${picked.length})`} hint="Shown first, in this order. Hidden products are skipped on the store.">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#B8924A]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products by name, SKU or category to add…" className={`${inputCls} pl-9`} />
        </div>
        {results.length > 0 && (
          <ul className="rounded-xl border border-[#B8924A]/30 divide-y divide-[#B8924A]/15 bg-[#140D0B]">
            {results.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPicked([...picked, p.id]);
                    setQuery('');
                  }}
                  className="w-full flex items-center gap-3 p-2 text-left hover:bg-[#2B211C]"
                >
                  <Thumb src={p.image} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-white truncate">{p.name}</span>
                    <span className="block text-[10px] text-[#E8D5C8]/50">
                      {p.category} · {formatINR(p.price)} {!p.isPublished && '· hidden'}
                    </span>
                  </span>
                  <Plus className="w-4 h-4 text-[#B8924A]" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {picked.length > 0 ? (
          <ol className="rounded-xl border border-[#B8924A]/25 divide-y divide-[#B8924A]/15">
            {picked.map((id, i) => {
              const p = byId.get(id);
              return (
                <li key={id} className="flex items-center gap-3 p-2">
                  <span className="w-6 text-center font-bold text-[#B8924A]">{i + 1}</span>
                  <Thumb src={p?.image ?? null} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-white truncate">{p?.name ?? 'Deleted product'}</span>
                    {p && !p.isPublished && <span className="text-[10px] text-amber-400">Hidden on store</span>}
                  </span>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-1 rounded text-gray-300 hover:text-white disabled:opacity-30" aria-label="Move earlier">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === picked.length - 1} className="p-1 rounded text-gray-300 hover:text-white disabled:opacity-30" aria-label="Move later">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => setPicked(picked.filter((x) => x !== id))} className="p-1 rounded text-red-400 hover:bg-red-500/20" aria-label="Remove from row">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-[#E8D5C8]/50">No hand-picked products. {rule === 'MANUAL' ? 'Add at least one.' : 'The row uses its rule only.'}</p>
        )}
      </Section>
    </Modal>
  );
}

function Thumb({ src }: { src: string | null }) {
  return (
    <span className="w-9 h-11 shrink-0 rounded-md overflow-hidden bg-[#2B211C] border border-[#B8924A]/20">
      {src && <img src={src} alt="" className="w-full h-full object-cover" />}
    </span>
  );
}
