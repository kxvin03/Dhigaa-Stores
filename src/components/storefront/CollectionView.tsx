'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from './ProductCard';
import QuickViewModal from './QuickViewModal';
import { useDialog } from '@/hooks/useDialog';
import type { CatalogProduct } from '@/lib/catalog';
import {
  COLOR_FAMILIES,
  EMPTY_FILTERS,
  FABRIC_FAMILIES,
  OCCASION_FAMILIES,
  PRICE_RANGES,
  SORT_OPTIONS,
  type FilterState,
  type SortId,
  activeFilterCount,
  applyFilters,
  isOnSale,
  parseFilters,
  attributeFacets,
  toggleAttrFilter,
  presentFamilies,
  serializeFilters,
} from '@/lib/facets';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 24;

type ListKey = 'fabric' | 'occasion' | 'color' | 'price';

export interface CollectionViewProps {
  title: string;
  subtitle?: string;
  description?: string;
  products: CatalogProduct[];
  loading?: boolean;
  /** Set on /collections/[slug]: the category is fixed and its filter is hidden. */
  lockedCategory?: string;
  breadcrumb: { label: string; href?: string }[];
  /** Shown above the grid when a collection is empty and newest products are shown instead. */
  notice?: string;
}

/**
 * Collection page body: header, filters (sidebar on desktop, drawer on mobile),
 * sort, product grid and "Load more". Filter state lives in the URL query.
 */
export default function CollectionView({
  title,
  subtitle,
  description,
  products,
  loading = false,
  lockedCategory,
  breadcrumb,
  notice,
}: CollectionViewProps) {
  const router = useRouter();
  const pathname = usePathname() || '/shop';
  const searchParams = useSearchParams();
  const filters = useMemo(() => {
    const f = parseFilters(searchParams);
    return lockedCategory ? { ...f, category: null } : f;
  }, [searchParams, lockedCategory]);

  const [visible, setVisible] = useState(PAGE_SIZE);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickView, setQuickView] = useState<CatalogProduct | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  useDialog(drawerOpen, () => setDrawerOpen(false), drawerRef, filterButtonRef);

  const setFilters = (next: FilterState) => {
    const qs = serializeFilters(next, { includeCategory: !lockedCategory });
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // A new filter set starts from the first page again.
  const filterKey = searchParams.toString();
  useEffect(() => setVisible(PAGE_SIZE), [filterKey]);

  const results = useMemo(() => applyFilters(products, filters), [products, filters]);
  const shown = results.slice(0, visible);
  const count = activeFilterCount(filters);

  const toggle = (key: ListKey, id: string) => {
    const cur = filters[key];
    setFilters({ ...filters, [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
  };
  const clearAll = () =>
    setFilters({ ...EMPTY_FILTERS, category: filters.category, sort: filters.sort, search: filters.search });

  const panel = (
    <FilterPanel
      products={products}
      filters={filters}
      showCategory={!lockedCategory}
      onToggle={toggle}
      onChange={setFilters}
    />
  );

  const chips = activeChips(filters, products);

  return (
    <div className="retail-container py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-rt-text/60">
        <ol className="flex flex-wrap items-center gap-1.5">
          {breadcrumb.map((b, i) => (
            <li key={b.label} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="h-3 w-3" aria-hidden />}
              {b.href ? (
                <Link href={b.href} className="hover:text-rt-muted">
                  {b.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-rt-text">
                  {b.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <header className="mt-6 text-center">
        {subtitle && <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-rt-muted">{subtitle}</p>}
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-rt-text">{title}</h1>
        {description && <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-rt-text/70">{description}</p>}
        {filters.search && (
          <p className="mt-3 text-sm text-rt-text/70">
            Results for “{filters.search}”{' '}
            <button type="button" onClick={() => setFilters({ ...filters, search: '' })} className="ml-1 underline hover:text-rt-muted">
              Clear search
            </button>
          </p>
        )}
      </header>

      {notice && <p className="mx-auto mt-6 max-w-xl border border-line bg-rt-soft/40 p-3 text-center text-sm text-rt-text/70">{notice}</p>}

      {/* Toolbar */}
      <div className="mt-8 flex items-center justify-between gap-3 border-y border-line py-3">
        <button
          ref={filterButtonRef}
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-rt-text lg:hidden"
          aria-expanded={drawerOpen}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filter{count ? ` (${count})` : ''}
        </button>
        <p className="hidden text-sm text-rt-text/70 lg:block" aria-live="polite">
          {loading ? 'Loading products…' : `${results.length} ${results.length === 1 ? 'product' : 'products'}`}
        </p>
        <label className="flex items-center gap-2 text-xs text-rt-text/70">
          <span className="hidden sm:inline">Sort by</span>
          <select
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value as SortId })}
            className="border border-line bg-transparent px-3 py-2 text-xs text-rt-text focus:border-rt-text focus:outline-none dark:bg-rt-bg"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {chips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <button
              key={c.key + (c.key === 'attr' ? c.attrKey : '') + c.id}
              type="button"
              onClick={() =>
                c.key === 'attr'
                  ? setFilters(toggleAttrFilter(filters, c.attrKey, c.id))
                  : c.key === 'sale' || c.key === 'inStock'
                    ? setFilters({ ...filters, [c.key]: false })
                    : toggle(c.key, c.id)
              }
              className="flex items-center gap-1.5 border border-line px-3 py-1.5 text-xs text-rt-text hover:border-rt-text"
              aria-label={`Remove filter: ${c.label}`}
            >
              {c.label}
              <X className="h-3 w-3" aria-hidden />
            </button>
          ))}
          <button type="button" onClick={clearAll} className="text-xs text-rt-text underline underline-offset-2 hover:text-rt-muted">
            Clear all
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          {panel}
        </aside>

        <div>
          {loading ? (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3" aria-busy="true" aria-label="Loading products">
              {Array.from({ length: 6 }).map((_, i) => (
                <li key={i} className="space-y-3">
                  <div className="aspect-[3/4] animate-pulse bg-rt-soft" />
                  <div className="h-3 w-4/5 animate-pulse bg-rt-soft" />
                </li>
              ))}
            </ul>
          ) : results.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-serif text-xl text-rt-text">No products match these filters</p>
              <button type="button" onClick={clearAll} className="btn-outline mt-5">
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
                {shown.map((p, i) => (
                  <li key={p.id}>
                    <ProductCard product={p} onQuickView={setQuickView} priority={i < 4} />
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-col items-center gap-3">
                <p className="text-xs text-rt-text/60">
                  Showing {shown.length} of {results.length}
                </p>
                {shown.length < results.length && (
                  <button type="button" onClick={() => setVisible((v) => v + PAGE_SIZE)} className="btn-outline">
                    Load more
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-modal flex lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} aria-hidden />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            className="relative ml-auto flex h-full w-[88%] max-w-sm flex-col bg-white dark:bg-rt-bg"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-rt-text">Filter</p>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close filters" className="grid h-9 w-9 place-items-center text-rt-text">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{panel}</div>
            <div className="grid grid-cols-2 gap-3 border-t border-line p-4">
              <button type="button" onClick={clearAll} className="btn-outline !px-3">
                Clear all
              </button>
              <button type="button" onClick={() => setDrawerOpen(false)} className="btn-solid !px-3">
                View {results.length}
              </button>
            </div>
          </div>
        </div>
      )}

      {quickView && <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />}
    </div>
  );
}

type Chip =
  | { key: ListKey; id: string; label: string }
  | { key: 'sale' | 'inStock'; id: string; label: string }
  | { key: 'attr'; attrKey: string; id: string; label: string };

function activeChips(f: FilterState, products: CatalogProduct[]): Chip[] {
  const attrLabel = (key: string) => {
    for (const p of products) {
      const spec = p.specs.find((s) => s.key === key);
      if (spec) return spec.label;
    }
    return key;
  };
  const label = (list: { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? id;
  return [
    ...f.fabric.map((id) => ({ key: 'fabric' as const, id, label: label(FABRIC_FAMILIES, id) })),
    ...f.occasion.map((id) => ({ key: 'occasion' as const, id, label: label(OCCASION_FAMILIES, id) })),
    ...f.color.map((id) => ({ key: 'color' as const, id, label: label(COLOR_FAMILIES, id) })),
    ...f.price.map((id) => ({ key: 'price' as const, id, label: label([...PRICE_RANGES], id) })),
    ...(f.sale ? [{ key: 'sale' as const, id: 'sale', label: 'On sale' }] : []),
    ...(f.inStock ? [{ key: 'inStock' as const, id: 'instock', label: 'In stock' }] : []),
    ...Object.entries(f.attrs).flatMap(([attrKey, values]) =>
      values.map((id) => ({ key: 'attr' as const, attrKey, id, label: `${attrLabel(attrKey)}: ${id}` }))
    ),
  ];
}

function FilterPanel({
  products,
  filters,
  showCategory,
  onToggle,
  onChange,
}: {
  products: CatalogProduct[];
  filters: FilterState;
  showCategory: boolean;
  onToggle: (key: ListKey, id: string) => void;
  onChange: (f: FilterState) => void;
}) {
  const radioName = `category-${React.useId()}`;
  const categories = useMemo(() => {
    const map = new Map<string, { id: string; label: string; count: number }>();
    for (const p of products) {
      const c = map.get(p.category.slug);
      if (c) c.count++;
      else map.set(p.category.slug, { id: p.category.slug, label: p.category.name, count: 1 });
    }
    return Array.from(map.values());
  }, [products]);

  const fabrics = useMemo(() => presentFamilies(products, FABRIC_FAMILIES, (p) => p.fabric), [products]);
  const occasions = useMemo(() => presentFamilies(products, OCCASION_FAMILIES, (p) => p.occasion), [products]);
  const colors = useMemo(() => presentFamilies(products, COLOR_FAMILIES, (p) => p.color), [products]);
  const prices = PRICE_RANGES.map((r) => ({
    ...r,
    count: products.filter((p) => p.price >= r.min && p.price <= r.max).length,
  })).filter((r) => r.count > 0);
  const paramFacets = useMemo(() => attributeFacets(products), [products]);
  const saleCount = products.filter(isOnSale).length;
  const inStockCount = products.filter((p) => p.stock > 0).length;

  return (
    <div className="divide-y divide-line">
      {showCategory && categories.length > 1 && (
        <FilterGroup title="Category">
          <li>
            <Check label="All products" checked={!filters.category} onChange={() => onChange({ ...filters, category: null })} radio={radioName} />
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Check
                label={c.label}
                count={c.count}
                radio={radioName}
                checked={filters.category === c.id}
                onChange={() => onChange({ ...filters, category: c.id })}
              />
            </li>
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Availability">
        <li>
          <Check label="In stock" count={inStockCount} checked={filters.inStock} onChange={() => onChange({ ...filters, inStock: !filters.inStock })} />
        </li>
        {saleCount > 0 && (
          <li>
            <Check label="On sale" count={saleCount} checked={filters.sale} onChange={() => onChange({ ...filters, sale: !filters.sale })} />
          </li>
        )}
      </FilterGroup>

      {prices.length > 0 && (
        <FilterGroup title="Price">
          {prices.map((r) => (
            <li key={r.id}>
              <Check label={r.label} count={r.count} checked={filters.price.includes(r.id)} onChange={() => onToggle('price', r.id)} />
            </li>
          ))}
        </FilterGroup>
      )}

      {fabrics.length > 0 && (
        <FilterGroup title="Fabric">
          {fabrics.map((f) => (
            <li key={f.id}>
              <Check label={f.label} count={f.count} checked={filters.fabric.includes(f.id)} onChange={() => onToggle('fabric', f.id)} />
            </li>
          ))}
        </FilterGroup>
      )}

      {occasions.length > 0 && (
        <FilterGroup title="Occasion">
          {occasions.map((f) => (
            <li key={f.id}>
              <Check label={f.label} count={f.count} checked={filters.occasion.includes(f.id)} onChange={() => onToggle('occasion', f.id)} />
            </li>
          ))}
        </FilterGroup>
      )}

      {colors.length > 0 && (
        <FilterGroup title="Colour">
          {colors.map((f) => (
            <li key={f.id}>
              <Check
                label={f.label}
                count={f.count}
                swatch={f.swatch}
                checked={filters.color.includes(f.id)}
                onChange={() => onToggle('color', f.id)}
              />
            </li>
          ))}
        </FilterGroup>
      )}

      {paramFacets.map((facet) => (
        <FilterGroup key={facet.key} title={facet.label}>
          {facet.options.map((o) => (
            <li key={o.value}>
              <Check
                label={o.value}
                count={o.count}
                checked={(filters.attrs[facet.key] ?? []).includes(o.value)}
                onChange={() => onChange(toggleAttrFilter(filters, facet.key, o.value))}
              />
            </li>
          ))}
        </FilterGroup>
      ))}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className="group py-4 first:pt-0">
      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-rt-text [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" aria-hidden />
      </summary>
      <ul className="mt-3 space-y-2">{children}</ul>
    </details>
  );
}

function Check({
  label,
  count,
  checked,
  onChange,
  swatch,
  radio,
}: {
  label: string;
  count?: number;
  checked: boolean;
  onChange: () => void;
  swatch?: string;
  /** Radio group name; a checkbox when omitted. */
  radio?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-rt-text/80 hover:text-rt-text">
      <input
        type={radio ? 'radio' : 'checkbox'}
        name={radio}
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 accent-black"
      />
      {swatch && <span className="h-4 w-4 rounded-full border border-line" style={{ backgroundColor: swatch }} aria-hidden />}
      <span className={cn('flex-1', checked && 'font-medium text-rt-text')}>{label}</span>
      {count != null && <span className="text-xs text-rt-text/45">{count}</span>}
    </label>
  );
}
