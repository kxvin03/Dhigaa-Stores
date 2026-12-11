'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '@/components/storefront/ProductCard';
import QuickViewModal from '@/components/storefront/QuickViewModal';
import type { CatalogProduct } from '@/lib/catalog';
import type { CatalogStatus } from '@/hooks/useCatalog';

const DEFAULT_MAX_ITEMS = 8;

/**
 * A titled, horizontally scrolling row of product cards with a "View all" link.
 * Hidden when the catalog has loaded and the row has no products.
 */
export default function ProductRow({
  title,
  subtitle,
  products,
  maxItems = DEFAULT_MAX_ITEMS,
  status = 'ready',
  viewAllHref,
  totalCount,
}: {
  title: string;
  subtitle?: string | null;
  products: CatalogProduct[];
  /** How many cards the row shows (Admin → Homepage Rows). */
  maxItems?: number;
  status?: CatalogStatus;
  viewAllHref?: string;
  /** Shown as "View all (N)"; defaults to the number of products given. */
  totalCount?: number;
}) {
  const scroller = useRef<HTMLUListElement>(null);
  const [quickView, setQuickView] = useState<CatalogProduct | null>(null);
  const items = products.slice(0, Math.max(1, maxItems));
  const total = totalCount ?? products.length;

  if (status !== 'loading' && items.length === 0) return null;

  const scrollBy = (dir: number) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <section className="retail-container py-10 sm:py-12" aria-label={title}>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="mt-1.5 text-sm text-rt-muted">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          {viewAllHref && status !== 'loading' && (
            <Link
              href={viewAllHref}
              className="text-xs font-semibold uppercase tracking-[0.16em] text-rt-text underline underline-offset-4 hover:text-rt-muted whitespace-nowrap"
            >
              View all{total > 0 ? ` (${total})` : ''}
            </Link>
          )}
          {items.length > 4 && (
            <div className="hidden md:flex gap-2">
              <button type="button" onClick={() => scrollBy(-1)} aria-label={`Scroll ${title} left`} className="grid h-9 w-9 place-items-center border border-line text-rt-text hover:border-rt-text">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => scrollBy(1)} aria-label={`Scroll ${title} right`} className="grid h-9 w-9 place-items-center border border-line text-rt-text hover:border-rt-text">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {status === 'loading' ? (
        <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4" aria-busy="true" aria-label="Loading products">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="space-y-3">
              <div className="aspect-[3/4] animate-pulse bg-rt-soft" />
              <div className="h-3 w-4/5 animate-pulse bg-rt-soft" />
              <div className="h-3 w-2/5 animate-pulse bg-rt-soft" />
            </li>
          ))}
        </ul>
      ) : (
        <ul
          ref={scroller}
          className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:gap-6 sm:px-0"
        >
          {items.map((p) => (
            <li key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-[calc(25%-1.125rem)]">
              <ProductCard product={p} onQuickView={setQuickView} />
            </li>
          ))}
        </ul>
      )}

      {quickView && <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />}
    </section>
  );
}
