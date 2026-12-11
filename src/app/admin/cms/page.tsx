'use client';

import React, { useEffect, useState } from 'react';
import { Layers, Trash2, Check, MoveUp, MoveDown, Sparkles, Loader2, Plus, ExternalLink } from 'lucide-react';
import { useAdminStoreConfig } from '@/hooks/useAdminStoreConfig';
import { AdminLoading, AdminStatusBanner } from '@/components/admin/AdminStatus';
import { HOME_SECTIONS, type Announcement, type HomeSectionState } from '@/lib/storeConfigShared';
import { collectionKeyFromSection, ruleSummary, withAllCollections, type HomeCollectionData } from '@/lib/homeCollections';
import { adminFetch } from '@/components/admin/ui';

const SECTION_INFO = Object.fromEntries(HOME_SECTIONS.map((s) => [s.id, s]));

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#140D0B] border border-[#B8924A]/30 text-xs text-[#F5EEE2] placeholder:text-[#E8D5C8]/30 focus:outline-none focus:border-[#B8924A]';

function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

export default function AdminCMSPage() {
  const { config, loadError, saving, status, save } = useAdminStoreConfig();
  const [activeTab, setActiveTab] = useState<'sections' | 'announcements'>('sections');
  const [sections, setSections] = useState<HomeSectionState[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [draft, setDraft] = useState<Announcement>({ text: '', link: '' });
  // Homepage rows (Admin → Homepage Rows), to label "collection:<key>" sections.
  const [rows, setRows] = useState<Omit<HomeCollectionData, 'productIds'>[] | null>(null);

  useEffect(() => {
    adminFetch<{ collections: Omit<HomeCollectionData, 'productIds'>[] }>('/api/admin/catalog-setup')
      .then((d) => setRows(d.collections))
      .catch(() => setRows([]));
  }, []);

  // The saved layout, reconciled with the rows that exist (new rows appear hidden at the end).
  const savedSections = React.useMemo(
    () => (config && rows ? withAllCollections(config.settings.homeSections, rows.map((r) => r.key)) : null),
    [config, rows]
  );

  useEffect(() => {
    if (!config || !savedSections) return;
    setSections(savedSections);
    setAnnouncements(config.settings.announcements);
  }, [config, savedSections]);

  const sectionInfo = (id: string) => {
    const key = collectionKeyFromSection(id);
    if (key === null) return SECTION_INFO[id];
    const row = rows?.find((r) => r.key === key);
    return row ? { label: `Product row: ${row.title}`, description: ruleSummary(row) + ' · edit in Homepage Rows' } : undefined;
  };

  if (!config || !savedSections) {
    return (
      <div className="space-y-6">
        <Header />
        <AdminLoading error={loadError} />
      </div>
    );
  }

  const dirty =
    JSON.stringify(sections) !== JSON.stringify(savedSections) ||
    JSON.stringify(announcements) !== JSON.stringify(config.settings.announcements);

  const publish = () =>
    save({ settings: { homeSections: sections, announcements } }, 'Published — the storefront now uses this layout and ticker.');

  const addAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.text.trim()) return;
    setAnnouncements((prev) => [...prev, { text: draft.text.trim(), link: draft.link.trim() }]);
    setDraft({ text: '', link: '' });
  };

  const updateAnnouncement = (index: number, patch: Partial<Announcement>) =>
    setAnnouncements((prev) => prev.map((a, i) => (i === index ? { ...a, ...patch } : a)));

  return (
    <div className="space-y-6">
      <Header
        action={
          <button
            onClick={publish}
            disabled={saving || !dirty}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B8924A] text-[#1B1512] font-bold text-xs hover:bg-[#997334] transition-colors shadow-gold-glow disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>{dirty ? 'Publish Changes' : 'Published'}</span>
          </button>
        }
      />

      <AdminStatusBanner status={status} />
      {dirty && !status && <p className="text-xs text-amber-300">Unsaved changes — click Publish Changes to update the storefront.</p>}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#B8924A]/20 pb-2">
        {(
          [
            ['sections', `Homepage Sections (${sections.filter((s) => s.visible).length}/${sections.length} visible)`],
            ['announcements', `Announcement Ticker (${announcements.length})`],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === tab ? 'bg-[#B8924A] text-[#1B1512]' : 'text-[#E8D5C8]/80 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'sections' && (
        <div className="space-y-3">
          <p className="text-xs text-[#E8D5C8]/60">Order and visibility of the sections on the homepage, top to bottom.</p>
          {sections.map((sec, idx) => {
            const info = sectionInfo(sec.id);
            return (
              <div
                key={sec.id}
                className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                  sec.visible ? 'bg-[#1E1714] border-[#B8924A]/30' : 'bg-[#140D0B] border-gray-800 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#140D0B] text-[#B8924A] font-bold text-xs flex items-center justify-center border border-[#B8924A]/30">
                    {idx + 1}
                  </span>
                  <div>
                    <h4 className="text-xs sm:text-sm font-semibold text-white">{info?.label ?? sec.id}</h4>
                    <span className="text-[10px] text-[#E8D5C8]/60">{info?.description}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSections((prev) => move(prev, idx, -1))}
                    disabled={idx === 0}
                    className="p-1.5 rounded bg-[#140D0B] text-gray-300 hover:text-white disabled:opacity-30"
                    title="Move up"
                  >
                    <MoveUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setSections((prev) => move(prev, idx, 1))}
                    disabled={idx === sections.length - 1}
                    className="p-1.5 rounded bg-[#140D0B] text-gray-300 hover:text-white disabled:opacity-30"
                    title="Move down"
                  >
                    <MoveDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      setSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, visible: !s.visible } : s)))
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      sec.visible ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/40' : 'bg-gray-800 text-gray-400'
                    }`}
                  >
                    {sec.visible ? 'Visible' : 'Hidden'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'announcements' && (
        <div className="space-y-4">
          <p className="text-xs text-[#E8D5C8]/60">
            Rotating messages in the dark bar at the top of every page except the homepage. Link is optional: use a store
            path like <span className="font-mono">/shop</span> or a full https:// link.
          </p>
          <form onSubmit={addAnnouncement} className="flex flex-col sm:flex-row gap-2">
            <input
              value={draft.text}
              onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
              maxLength={160}
              placeholder="Add promo text or delivery notice…"
              className={`${inputCls} flex-[2]`}
            />
            <input
              value={draft.link}
              onChange={(e) => setDraft((d) => ({ ...d, link: e.target.value }))}
              placeholder="Link (optional), e.g. /shop"
              className={`${inputCls} flex-1`}
            />
            <button
              type="submit"
              disabled={!draft.text.trim() || announcements.length >= 12}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#B8924A] text-[#1B1512] font-semibold text-xs hover:bg-[#997334] transition-colors shrink-0 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>

          {announcements.length === 0 && (
            <p className="text-xs text-[#E8D5C8]/60 py-6 text-center">No announcements — the ticker will be empty.</p>
          )}

          <div className="space-y-2">
            {announcements.map((a, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-[#1E1714] border border-[#B8924A]/20 flex flex-col sm:flex-row sm:items-center gap-2">
                <Sparkles className="hidden sm:block w-3.5 h-3.5 text-[#B8924A] shrink-0" />
                <input
                  value={a.text}
                  onChange={(e) => updateAnnouncement(idx, { text: e.target.value })}
                  maxLength={160}
                  className={`${inputCls} flex-[2]`}
                />
                <div className="flex items-center gap-1 flex-1">
                  <input
                    value={a.link}
                    onChange={(e) => updateAnnouncement(idx, { link: e.target.value })}
                    placeholder="No link"
                    className={`${inputCls} font-mono`}
                  />
                  {a.link && (
                    <a href={a.link} target="_blank" rel="noreferrer" className="p-1.5 text-[#B8924A]" title="Open link">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setAnnouncements((prev) => move(prev, idx, -1))}
                    disabled={idx === 0}
                    className="p-1.5 rounded text-gray-300 hover:text-white disabled:opacity-30"
                    title="Move up"
                  >
                    <MoveUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setAnnouncements((prev) => move(prev, idx, 1))}
                    disabled={idx === announcements.length - 1}
                    className="p-1.5 rounded text-gray-300 hover:text-white disabled:opacity-30"
                    title="Move down"
                  >
                    <MoveDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setAnnouncements((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-gray-400 hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Header({ action }: { action?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#B8924A]" />
          <span>Visual CMS &amp; Homepage Builder</span>
        </h2>
        <p className="text-xs text-[#E8D5C8]/80 mt-1">Rearrange and show/hide homepage sections, and edit the announcement ticker.</p>
      </div>
      {action}
    </div>
  );
}
