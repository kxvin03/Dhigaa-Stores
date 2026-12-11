'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Lock, Pencil, Plus, SlidersHorizontal, Tag, Trash2, X } from 'lucide-react';
import {
  ATTRIBUTE_TYPES,
  ATTRIBUTE_TYPE_LABELS,
  attributeKeyFromLabel,
  type AttributeDef,
  type AttributeType,
} from '@/lib/attributes';
import {
  Button,
  Card,
  Chip,
  ErrorNote,
  Modal,
  PageHeader,
  Section,
  SuccessNote,
  ToggleTile,
  adminFetch,
  inputCls,
  labelCls,
} from '@/components/admin/ui';
import { AdminLoading } from '@/components/admin/AdminStatus';

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Badge {
  id: string;
  label: string;
  bgColor: string;
  textColor: string;
  isActive: boolean;
  displayOrder: number;
  productCount: number;
}

export default function ParametersPage() {
  const [tab, setTab] = useState<'parameters' | 'badges'>('parameters');

  return (
    <div className="space-y-6">
      <PageHeader
        icon={SlidersHorizontal}
        title="Parameters & Badges"
        description="Parameters are the details every product carries (fabric, saree length, blouse included…). Choose where each one shows: on product cards, on the product page, and as a shop filter. Card badges are the labels shown on product photos."
      />
      <div className="flex gap-2 border-b border-[#B8924A]/20 pb-2">
        {(
          [
            ['parameters', 'Product parameters', SlidersHorizontal],
            ['badges', 'Card badges', Tag],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              tab === id ? 'bg-[#B8924A] text-[#1B1512]' : 'text-[#E8D5C8]/80 hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>
      {tab === 'parameters' ? <ParametersTab /> : <BadgesTab />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Parameters
// ---------------------------------------------------------------------------

function ParametersTab() {
  const [attributes, setAttributes] = useState<AttributeDef[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<AttributeDef | 'new' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await adminFetch<{ attributes: AttributeDef[]; categories: Category[] }>('/api/admin/attributes');
      setAttributes(data.attributes);
      setCategories(data.categories);
    } catch (e: any) {
      setLoadError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!attributes) return <AdminLoading error={loadError} />;

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Deleted category';

  /** Swaps display order with the neighbour and saves both. */
  const move = async (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= attributes.length) return;
    const next = [...attributes];
    [next[index], next[target]] = [next[target], next[index]];
    setAttributes(next);
    setError('');
    try {
      // Rewrite every position 1..n so old duplicate orders can't confuse the sort.
      await Promise.all(
        next.map((attr, i) => adminFetch(`/api/admin/attributes/${attr.id}`, { method: 'PATCH', json: { displayOrder: i + 1 } }))
      );
    } catch (e: any) {
      setError(e.message);
      load();
    }
  };

  const quickToggle = async (attr: AttributeDef, patch: Partial<AttributeDef>) => {
    setError('');
    setAttributes((prev) => prev!.map((x) => (x.id === attr.id ? { ...x, ...patch } : x)));
    try {
      await adminFetch(`/api/admin/attributes/${attr.id}`, { method: 'PATCH', json: patch });
    } catch (e: any) {
      setError(e.message);
      load();
    }
  };

  const remove = async (attr: AttributeDef) => {
    if (!window.confirm(`Delete the parameter "${attr.label}"? Values already entered on products will no longer show.`)) return;
    setError('');
    try {
      await adminFetch(`/api/admin/attributes/${attr.id}`, { method: 'DELETE' });
      setMessage(`Deleted "${attr.label}".`);
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#E8D5C8]/60">
          Built-in parameters (<Lock className="inline w-3 h-3" />) come from the product form&apos;s fixed fields; you can rename,
          reorder and place them. Custom parameters appear in the product form under “Product parameters”.
        </p>
        <Button variant="primary" onClick={() => setEditing('new')}>
          <Plus className="w-3.5 h-3.5" /> New parameter
        </Button>
      </div>
      <SuccessNote>{message}</SuccessNote>
      <ErrorNote>{error}</ErrorNote>

      <Card className="p-0 overflow-x-auto">
        <table className="w-full min-w-[760px] text-xs">
          <thead className="bg-[#140D0B] text-[10px] uppercase tracking-wider text-[#E8D5C8]/60">
            <tr>
              <th className="text-left p-3 w-16">Order</th>
              <th className="text-left p-3">Parameter</th>
              <th className="text-left p-3">Type</th>
              <th className="text-left p-3">Categories</th>
              <th className="text-center p-3">On card</th>
              <th className="text-center p-3">On page</th>
              <th className="text-center p-3">Filter</th>
              <th className="text-center p-3">Active</th>
              <th className="p-3 w-20" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#B8924A]/15">
            {attributes.map((a, i) => (
              <tr key={a.id} className={a.isActive ? '' : 'opacity-50'}>
                <td className="p-3">
                  <div className="flex gap-1">
                    <button onClick={() => move(i, -1)} disabled={i === 0} className="p-1 rounded text-gray-300 hover:text-white disabled:opacity-30" aria-label={`Move ${a.label} up`}>
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => move(i, 1)} disabled={i === attributes.length - 1} className="p-1 rounded text-gray-300 hover:text-white disabled:opacity-30" aria-label={`Move ${a.label} down`}>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    {a.isBuiltIn && <Lock className="w-3 h-3 text-[#B8924A]" aria-label="Built-in" />}
                    {a.label}
                    {a.required && <Chip tone="red">Required</Chip>}
                  </div>
                  <div className="font-mono text-[10px] text-[#E8D5C8]/40">{a.key}</div>
                </td>
                <td className="p-3 text-[#E8D5C8]/80">
                  {ATTRIBUTE_TYPE_LABELS[a.type]}
                  {a.unit && <span className="text-[#E8D5C8]/50"> · {a.unit}</span>}
                  {a.options.length > 0 && <div className="text-[10px] text-[#E8D5C8]/45 line-clamp-1">{a.options.join(', ')}</div>}
                </td>
                <td className="p-3 text-[#E8D5C8]/80">
                  {a.categoryIds.length === 0 ? <Chip tone="gray">All</Chip> : a.categoryIds.map(categoryName).join(', ')}
                </td>
                <PlacementCell checked={a.showOnCard} onChange={(v) => quickToggle(a, { showOnCard: v })} label={`Show ${a.label} on cards`} />
                <PlacementCell checked={a.showOnProductPage} onChange={(v) => quickToggle(a, { showOnProductPage: v })} label={`Show ${a.label} on product page`} />
                <PlacementCell
                  checked={a.filterable}
                  disabled={a.isBuiltIn || !['SELECT', 'MULTISELECT', 'BOOLEAN'].includes(a.type)}
                  onChange={(v) => quickToggle(a, { filterable: v })}
                  label={`Use ${a.label} as a shop filter`}
                />
                <PlacementCell checked={a.isActive} onChange={(v) => quickToggle(a, { isActive: v })} label={`${a.label} active`} />
                <td className="p-3">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => setEditing(a)} className="p-1.5 rounded text-[#E8D5C8] hover:bg-[#2B211C]" aria-label={`Edit ${a.label}`}>
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {!a.isBuiltIn && (
                      <button onClick={() => remove(a)} className="p-1.5 rounded text-red-400 hover:bg-red-500/20" aria-label={`Delete ${a.label}`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {attributes.length === 0 && (
              <tr>
                <td colSpan={9} className="p-6 text-center text-[#E8D5C8]/60">
                  No parameters yet. Run <span className="font-mono">npm run db:upgrade-admin</span> to add the built-in ones, or create one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
      <p className="text-[10px] text-[#E8D5C8]/45">
        Product cards show at most two parameters. Shop filters work for dropdown, multiple-choice and Yes/No parameters; fabric,
        occasion and colour already have their own filters.
      </p>

      {editing && (
        <ParameterEditor
          attribute={editing === 'new' ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={(label, created) => {
            setEditing(null);
            setMessage(created ? `Created "${label}". It now appears in the product form.` : `Saved "${label}".`);
            load();
          }}
        />
      )}
    </div>
  );
}

function PlacementCell({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <td className="p-3 text-center">
      {disabled ? (
        <span className="text-[#E8D5C8]/25" aria-label={`${label}: not available`}>
          —
        </span>
      ) : (
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#B8924A] w-4 h-4 cursor-pointer" aria-label={label} />
      )}
    </td>
  );
}

function ParameterEditor({
  attribute,
  categories,
  onClose,
  onSaved,
}: {
  attribute: AttributeDef | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (label: string, created: boolean) => void;
}) {
  const isNew = !attribute;
  const builtIn = attribute?.isBuiltIn ?? false;
  const [label, setLabel] = useState(attribute?.label ?? '');
  const [type, setType] = useState<AttributeType>(attribute?.type ?? 'TEXT');
  const [options, setOptions] = useState<string[]>(attribute?.options ?? []);
  const [optionDraft, setOptionDraft] = useState('');
  const [unit, setUnit] = useState(attribute?.unit ?? '');
  const [required, setRequired] = useState(attribute?.required ?? false);
  const [categoryIds, setCategoryIds] = useState<string[]>(attribute?.categoryIds ?? []);
  const [showOnCard, setShowOnCard] = useState(attribute?.showOnCard ?? false);
  const [showOnProductPage, setShowOnProductPage] = useState(attribute?.showOnProductPage ?? true);
  const [filterable, setFilterable] = useState(attribute?.filterable ?? false);
  const [isActive, setIsActive] = useState(attribute?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const hasChoices = type === 'SELECT' || type === 'MULTISELECT';
  const canFilter = !builtIn && (hasChoices || type === 'BOOLEAN');

  const addOption = () => {
    const v = optionDraft.trim();
    if (v && !options.some((o) => o.toLowerCase() === v.toLowerCase())) setOptions([...options, v]);
    setOptionDraft('');
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const body: Record<string, unknown> = { label, categoryIds, showOnCard, showOnProductPage, isActive };
      if (!builtIn) Object.assign(body, { type, options, unit, required, filterable: canFilter && filterable });
      if (isNew) {
        await adminFetch('/api/admin/attributes', { method: 'POST', json: body });
      } else {
        await adminFetch(`/api/admin/attributes/${attribute.id}`, { method: 'PATCH', json: body });
      }
      onSaved(label.trim(), isNew);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={isNew ? 'New parameter' : `Edit “${attribute.label}”`}
      subtitle={builtIn ? 'Built-in parameter: its value comes from the fixed product field' : attribute ? `Key: ${attribute.key}` : undefined}
      onClose={onClose}
      wide
      footer={
        <div className="space-y-3">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={save} disabled={!label.trim()}>
              {isNew ? 'Create parameter' : 'Save changes'}
            </Button>
          </div>
        </div>
      }
    >
      <Section title="Details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls} htmlFor="param-label">
              Name *
            </label>
            <input id="param-label" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Saree length" className={inputCls} />
            {isNew && label.trim() && <p className="mt-1 text-[#E8D5C8]/45">Key: <span className="font-mono">{attributeKeyFromLabel(label)}</span> (can&apos;t change later)</p>}
          </div>
          <div>
            <label className={labelCls} htmlFor="param-type">
              Type
            </label>
            <select id="param-type" value={type} disabled={builtIn} onChange={(e) => setType(e.target.value as AttributeType)} className={inputCls}>
              {ATTRIBUTE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ATTRIBUTE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          {!builtIn && (type === 'TEXT' || type === 'NUMBER') && (
            <div>
              <label className={labelCls} htmlFor="param-unit">
                Unit <span className="font-normal text-[#E8D5C8]/50">(optional)</span>
              </label>
              <input id="param-unit" value={unit} maxLength={16} onChange={(e) => setUnit(e.target.value)} placeholder="e.g. m, cm, g" className={inputCls} />
            </div>
          )}
        </div>

        {!builtIn && hasChoices && (
          <div>
            <span className={labelCls}>Choices *</span>
            <div className="flex flex-wrap gap-2 mb-2">
              {options.map((o) => (
                <span key={o} className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-[#B8924A]/15 border border-[#B8924A]/40 text-[#F5EEE2]">
                  {o}
                  <button type="button" onClick={() => setOptions(options.filter((x) => x !== o))} className="p-0.5 rounded-full hover:bg-black/30" aria-label={`Remove ${o}`}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {options.length === 0 && <span className="text-[#E8D5C8]/45">No choices yet. Add at least two.</span>}
            </div>
            <div className="flex gap-2">
              <input
                value={optionDraft}
                maxLength={80}
                onChange={(e) => setOptionDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addOption();
                  }
                }}
                placeholder="Type a choice and press Enter"
                className={inputCls}
              />
              <Button onClick={addOption} disabled={!optionDraft.trim()}>
                <Plus className="w-3.5 h-3.5" /> Add
              </Button>
            </div>
          </div>
        )}
      </Section>

      <Section title="Which products" hint="Leave all unticked to use this parameter for every category.">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const on = categoryIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setCategoryIds(on ? categoryIds.filter((x) => x !== c.id) : [...categoryIds, c.id])}
                className={`px-3 py-1.5 rounded-full border font-semibold transition-colors ${
                  on ? 'border-[#B8924A] bg-[#B8924A] text-[#140D0B]' : 'border-[#B8924A]/30 text-[#E8D5C8]/80 hover:text-white'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
        {!builtIn && <ToggleTile checked={required} onChange={setRequired} label="Required" hint="The product can't be saved without a value" />}
      </Section>

      <Section title="Where it shows">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ToggleTile checked={showOnCard} onChange={setShowOnCard} label="On product cards" hint="Under the name in rows and the shop grid (max two)" />
          <ToggleTile checked={showOnProductPage} onChange={setShowOnProductPage} label="On the product page" hint="In the Product details list and quick view" />
          <ToggleTile
            checked={canFilter && filterable}
            onChange={setFilterable}
            disabled={!canFilter}
            label="As a shop filter"
            hint={canFilter ? 'Shoppers can filter the shop by its choices' : builtIn ? 'Built-ins use the existing fabric/occasion/colour filters' : 'Only for dropdown, multiple-choice and Yes/No'}
          />
          <ToggleTile checked={isActive} onChange={setIsActive} label="Active" hint="Turn off to hide it everywhere without losing values" />
        </div>
      </Section>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------

const BADGE_PRESETS = [
  { bgColor: '#8B1E2E', textColor: '#FFFFFF' },
  { bgColor: '#B8924A', textColor: '#1B1512' },
  { bgColor: '#2B211C', textColor: '#F5EEE2' },
  { bgColor: '#3C7A55', textColor: '#FFFFFF' },
  { bgColor: '#24467A', textColor: '#FFFFFF' },
  { bgColor: '#F5EEE2', textColor: '#2B211C' },
];

function BadgePreview({ badge }: { badge: Pick<Badge, 'label' | 'bgColor' | 'textColor'> }) {
  return (
    <span className="inline-block px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em]" style={{ backgroundColor: badge.bgColor, color: badge.textColor }}>
      {badge.label || 'Badge'}
    </span>
  );
}

function BadgesTab() {
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<Badge | 'new' | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setBadges((await adminFetch<{ badges: Badge[] }>('/api/admin/badges')).badges);
    } catch (e: any) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (!badges) return <AdminLoading error={loadError} />;

  const patch = async (badge: Badge, body: Partial<Badge>) => {
    setError('');
    try {
      await adminFetch(`/api/admin/badges/${badge.id}`, { method: 'PATCH', json: body });
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const move = async (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= badges.length) return;
    const next = [...badges];
    [next[index], next[target]] = [next[target], next[index]];
    setBadges(next);
    try {
      await Promise.all(next.map((b, i) => adminFetch(`/api/admin/badges/${b.id}`, { method: 'PATCH', json: { displayOrder: i + 1 } })));
    } catch (e: any) {
      setError(e.message);
      load();
    }
  };

  const remove = async (badge: Badge) => {
    const used = badge.productCount ? ` ${badge.productCount} product(s) will show no badge.` : '';
    if (!window.confirm(`Delete the badge "${badge.label}"?${used}`)) return;
    setError('');
    try {
      await adminFetch(`/api/admin/badges/${badge.id}`, { method: 'DELETE' });
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#E8D5C8]/60">
          A badge sits on the top-left of the product photo, above the Sale label. Pick one per product in the product editor.
        </p>
        <Button variant="primary" onClick={() => setEditing('new')}>
          <Plus className="w-3.5 h-3.5" /> New badge
        </Button>
      </div>
      <ErrorNote>{error}</ErrorNote>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.map((b, i) => (
          <Card key={b.id} className={`space-y-3 ${b.isActive ? '' : 'opacity-50'}`}>
            <div className="flex items-start justify-between gap-2">
              <BadgePreview badge={b} />
              <div className="flex gap-1">
                <button onClick={() => move(i, -1)} disabled={i === 0} className="p-1 rounded text-gray-300 hover:text-white disabled:opacity-30" aria-label={`Move ${b.label} earlier`}>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => move(i, 1)} disabled={i === badges.length - 1} className="p-1 rounded text-gray-300 hover:text-white disabled:opacity-30" aria-label={`Move ${b.label} later`}>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-[#E8D5C8]/70">Used by {b.productCount} product{b.productCount === 1 ? '' : 's'}</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setEditing(b)}>
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
              <Button onClick={() => patch(b, { isActive: !b.isActive })}>{b.isActive ? 'Hide' : 'Show'}</Button>
              <Button variant="danger" onClick={() => remove(b)}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </Card>
        ))}
        {badges.length === 0 && (
          <Card className="sm:col-span-2 lg:col-span-3 text-center text-xs text-[#E8D5C8]/60">
            No badges yet. Create labels like “Festive”, “Limited edition” or “Handloom”.
          </Card>
        )}
      </div>

      {editing && (
        <BadgeEditor
          badge={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function BadgeEditor({ badge, onClose, onSaved }: { badge: Badge | null; onClose: () => void; onSaved: () => void }) {
  const [label, setLabel] = useState(badge?.label ?? '');
  const [bgColor, setBgColor] = useState(badge?.bgColor ?? BADGE_PRESETS[0].bgColor);
  const [textColor, setTextColor] = useState(badge?.textColor ?? BADGE_PRESETS[0].textColor);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const json = { label, bgColor, textColor };
      if (badge) await adminFetch(`/api/admin/badges/${badge.id}`, { method: 'PATCH', json });
      else await adminFetch('/api/admin/badges', { method: 'POST', json });
      onSaved();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={badge ? `Edit “${badge.label}”` : 'New card badge'}
      onClose={onClose}
      footer={
        <div className="space-y-3">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={save} disabled={!label.trim()}>
              {badge ? 'Save badge' : 'Create badge'}
            </Button>
          </div>
        </div>
      }
    >
      <div>
        <label className={labelCls} htmlFor="badge-label">
          Badge text *
        </label>
        <input id="badge-label" value={label} maxLength={24} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Festive" className={inputCls} />
      </div>
      <div>
        <span className={labelCls}>Colours</span>
        <div className="flex flex-wrap gap-2 mb-3">
          {BADGE_PRESETS.map((p) => (
            <button
              key={p.bgColor}
              type="button"
              onClick={() => {
                setBgColor(p.bgColor);
                setTextColor(p.textColor);
              }}
              className={`w-8 h-8 rounded-full border-2 ${bgColor === p.bgColor ? 'border-white' : 'border-transparent'}`}
              style={{ backgroundColor: p.bgColor }}
              aria-label={`Use colour ${p.bgColor}`}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ['Background', bgColor, setBgColor],
              ['Text', textColor, setTextColor],
            ] as const
          ).map(([name, value, setter]) => (
            <label key={name} className="text-[#E8D5C8]">
              {name}
              <div className="flex gap-2 mt-1">
                <input type="color" value={value} onChange={(e) => setter(e.target.value)} className="h-[34px] w-12 rounded-lg bg-[#140D0B] border border-[#B8924A]/40 cursor-pointer" />
                <input value={value} onChange={(e) => setter(e.target.value)} className={`${inputCls} font-mono`} />
              </div>
            </label>
          ))}
        </div>
      </div>
      <div>
        <span className={labelCls}>Preview</span>
        <div className="relative w-36 aspect-[3/4] rounded-lg bg-[#E8DED3] overflow-hidden">
          <div className="absolute left-2 top-2">
            <BadgePreview badge={{ label, bgColor, textColor }} />
          </div>
        </div>
      </div>
    </Modal>
  );
}
