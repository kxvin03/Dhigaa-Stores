'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ShoppingBag, Check } from 'lucide-react';
import { looks as lookConfig } from '@/data/home';
import { CatalogProduct, priceFor, variantLabel } from '@/lib/catalog';
import { CatalogStatus } from '@/hooks/useCatalog';
import { useAddToBag } from '@/lib/addToBag';
import { formatINR } from '@/lib/currency';
import ArcStage, { CarouselControls, LayoutCtx } from './primitives/ArcStage';
import { AddButton, WishlistButton } from './primitives/ProductActions';
import { CatalogNote, SkeletonRow } from './primitives/StateNote';
import { useProductOverlay } from './ProductOverlayContext';

interface ResolvedLook {
  id: string;
  name: string;
  saree: CatalogProduct;
  pieces: CatalogProduct[];
}

const layout = (d: number, { width, isMobile }: LayoutCtx) => {
  const a = Math.abs(d);
  const gap = isMobile ? Math.min(width * 0.62, 240) : Math.min(260, width * 0.26);
  return {
    x: d * gap,
    y: Math.min(a, 3) * (isMobile ? 10 : 22),
    z: -a * 90,
    scale: 1 - Math.min(a, 3) * 0.13,
    opacity: Math.max(0, 1 - a * 0.28),
    blur: Math.min(a, 3) * 2.6,
  };
};

/** 3 · Styled-look carousel with a synchronised "In this look" product panel. */
export default function TryTheLook({
  products,
  status,
}: {
  products: CatalogProduct[];
  status: CatalogStatus;
}) {
  const reduced = useReducedMotion();
  const overlay = useProductOverlay();
  const add = useAddToBag();
  const [index, setIndex] = useState(0);
  const [lookAdded, setLookAdded] = useState(false);

  const resolved = useMemo<ResolvedLook[]>(() => {
    const bySlug = new Map(products.map((p) => [p.slug, p]));
    return lookConfig
      .map((l) => {
        const saree = bySlug.get(l.sareeSlug);
        if (!saree) return null;
        const pieces = [saree, ...l.pieceSlugs.map((s) => bySlug.get(s))].filter(
          (p): p is CatalogProduct => !!p
        );
        return { id: l.id, name: l.name, saree, pieces };
      })
      .filter((l): l is ResolvedLook => !!l);
  }, [products]);

  const look = resolved[index];
  const total = look ? look.pieces.reduce((s, p) => s + priceFor(p, p.variants[0]), 0) : 0;
  const purchasable = look ? look.pieces.filter((p) => p.stock > 0) : [];

  const addFullLook = () => {
    if (!look) return;
    purchasable.forEach((p) => add(p, null, { useDefaultVariant: true }));
    setLookAdded(true);
    setTimeout(() => setLookAdded(false), 1600);
  };

  return (
    <section
      id="looks"
      aria-labelledby="looks-title"
      className="scroll-mt-24 overflow-x-clip bg-surface border-y border-hairline-soft"
    >
      <div className="mx-auto grid max-w-content lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* stage */}
        <div className="min-w-0 px-[var(--gutter)] py-[var(--section-y)]">
          <p className="flex items-center gap-3 text-eyebrow uppercase font-semibold text-ink-muted mb-4">
            <span aria-hidden className="block h-px w-8 bg-gold" />
            Styled head to toe
          </p>
          <h2 id="looks-title" className="font-serif font-bold text-h2 text-ink">
            Try the <span className="headline-gradient">Look.</span>
          </h2>
          <p className="mt-4 max-w-lg text-base text-ink-soft md:text-lg">
            Sarees paired with temple jewellery from the atelier. Pick a look to see every piece.
          </p>

          <div className="mt-10">
            {status === 'loading' && (
              <SkeletonRow count={3} itemClassName="w-[240px] md:w-[280px] aspect-[3/4.4]" />
            )}
            <CatalogNote status={status} />
            {status === 'ready' && resolved.length > 0 && (
              <>
                <ArcStage
                  items={resolved}
                  index={index}
                  onIndexChange={setIndex}
                  getKey={(l) => l.id}
                  layout={layout}
                  stepPx={({ isMobile, width }) => (isMobile ? Math.min(width * 0.62, 240) : 240)}
                  window={3}
                  mobileWindow={1}
                  loop
                  label="Styled looks"
                  itemLabel={(l, i) => `${l.name}, look ${i + 1} of ${resolved.length}`}
                  className="h-[440px] md:h-[520px]"
                  itemClassName="w-[230px] md:w-[290px]"
                  onActivate={(l) => overlay.open([l.saree], 0)}
                  renderItem={(l, { active }) => (
                    <figure className="relative">
                      <div
                        className={`relative aspect-[3/4.3] overflow-hidden rounded-t-full rounded-b-[28px] bg-surface-sunken transition-shadow duration-slow ${
                          active ? 'shadow-float ring-1 ring-secondary/60' : 'shadow-card'
                        }`}
                      >
                        <Image
                          src={l.saree.image}
                          alt={`${l.name} look featuring ${l.saree.name}`}
                          fill
                          sizes="(min-width:768px) 290px, 230px"
                          draggable={false}
                          className="object-cover object-top"
                        />
                      </div>
                      <figcaption
                        className={`mt-4 text-center text-xs font-semibold uppercase tracking-[0.22em] transition-opacity ${
                          active ? 'text-ink opacity-100' : 'opacity-0'
                        }`}
                      >
                        {l.name}
                      </figcaption>
                    </figure>
                  )}
                />
                <CarouselControls
                  className="mx-auto mt-6 max-w-xl"
                  index={index}
                  count={resolved.length}
                  label={look?.name}
                  onPrev={() => setIndex((i) => (i - 1 + resolved.length) % resolved.length)}
                  onNext={() => setIndex((i) => (i + 1) % resolved.length)}
                />
              </>
            )}
          </div>
        </div>

        {/* panel */}
        <aside
          aria-label="In this look"
          className="border-t border-hairline-soft bg-surface-raised px-[var(--gutter)] py-10 lg:border-l lg:border-t-0 lg:px-8 lg:py-[var(--section-y)]"
        >
          <p className="text-sm font-medium text-ink-soft">In this look</p>
          <AnimatePresence mode="wait" initial={false}>
            {look ? (
              <motion.div
                key={look.id}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <h3 className="mt-1 font-serif text-2xl font-bold text-ink">{look.name}</h3>
                <ul className="mt-5 divide-y divide-hairline-soft border-y border-hairline-soft">
                  {look.pieces.map((p, i) => (
                    <li key={p.id} className="flex items-center gap-4 py-4">
                      <button
                        type="button"
                        onClick={(e) => overlay.open(look.pieces, i, { returnFocus: e.currentTarget })}
                        className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-sunken"
                        aria-label={`View ${p.name}`}
                      >
                        <Image src={p.image} alt="" fill sizes="64px" className="object-cover" />
                        <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-white/90 text-[9px] font-bold text-ink">
                          {i + 1}
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-ink-soft">
                          Dhigaa · {p.category.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-sm text-ink">{p.name}</p>
                        <p className="mt-0.5 text-sm text-ink-muted">{formatINR(p.price)}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <WishlistButton product={p} size="sm" className="shadow-none ring-hairline" />
                        <AddButton product={p} size="sm" tone="light" list={look.pieces} />
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-ink">Complete the look</p>
                    <p className="text-xs text-ink-soft">
                      {look.pieces.length} {look.pieces.length === 1 ? 'piece' : 'pieces'}
                    </p>
                  </div>
                  <p className="font-serif text-2xl font-bold text-ink">{formatINR(total)}</p>
                </div>
                <button
                  type="button"
                  onClick={addFullLook}
                  disabled={purchasable.length === 0}
                  className="mt-5 flex h-14 w-full items-center justify-center gap-3 rounded-full bg-espresso text-base font-semibold text-cream shadow-card ring-1 ring-secondary/50 transition-colors hover:bg-[#3C2F28] disabled:opacity-40 dark:bg-secondary dark:text-[#1B1512]"
                >
                  {lookAdded ? <Check className="h-5 w-5" /> : <ShoppingBag className="h-5 w-5" />}
                  {lookAdded ? 'Added to bag' : 'Add full look to bag'}
                </button>
                {look.saree.variants.length > 1 && (
                  <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                    The saree is added as “{variantLabel(look.saree.variants[0])}”. For other
                    options, use + on the saree.
                  </p>
                )}
              </motion.div>
            ) : (
              <p className="mt-4 text-sm text-ink-soft">
                {status === 'loading' ? 'Loading looks…' : 'Looks will appear here.'}
              </p>
            )}
          </AnimatePresence>
        </aside>
      </div>
    </section>
  );
}
