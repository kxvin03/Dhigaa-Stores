'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, MessageCircle, X } from 'lucide-react';
import { CatalogProduct, CatalogVariant, priceFor, variantLabel } from '@/lib/catalog';
import { useAddToBag } from '@/lib/addToBag';
import { useDialog } from '@/hooks/useDialog';
import { formatINR } from '@/lib/currency';
import { cn } from '@/lib/utils';
import { GarmentOnHanger } from './Hanger';
import { WishlistButton } from './primitives/ProductActions';
import type { OverlayMode } from './ProductOverlayContext';
import { useStoreSettings } from '@/context/StoreConfigContext';
import { whatsappUrl } from '@/lib/storeConfigShared';


interface Props {
  list: CatalogProduct[];
  index: number;
  mode: OverlayMode;
  returnFocus: HTMLElement | null;
  onIndexChange: (i: number) => void;
  onClose: () => void;
}

/**
 * Focused product view. Opens from the rail (hanger lifted to centre) or from
 * any "+" that needs an option choice. Only real variants from the database are
 * offered; products without variants (e.g. jewellery) show no option picker.
 */
export default function ProductOverlay({
  list,
  index,
  mode,
  returnFocus,
  onIndexChange,
  onClose,
}: Props) {
  const storeSettings = useStoreSettings();
  const product = list[index];
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnRef = useRef<HTMLElement | null>(returnFocus);
  const reduced = useReducedMotion();
  const add = useAddToBag();
  const [variant, setVariant] = useState<CatalogVariant | null>(null);
  const [view, setView] = useState(0);
  const [dir, setDir] = useState(0);
  const [status, setStatus] = useState<string>('');

  useDialog(true, onClose, dialogRef, returnRef);

  // reset per product
  useEffect(() => {
    setVariant(product?.variants.length === 1 ? product.variants[0] : null);
    setView(0);
    setStatus('');
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!product) return null;

  const many = list.length > 1;
  const step = (delta: number) => {
    if (!many) return;
    setDir(delta);
    onIndexChange((index + delta + list.length) % list.length);
  };

  const needsChoice = product.variants.length > 1 && !variant;
  const unavailable = product.stock <= 0;
  const price = priceFor(product, variant);
  const hasBack = product.images.length > 1;
  const shownImage = product.images[view]?.url || product.image;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('[role="radiogroup"]')) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };

  const handleAdd = () => {
    const res = add(product, variant);
    if (res === 'needsOptions') setStatus('Please choose an option first.');
    else if (res === 'unavailable') setStatus('This piece is currently unavailable.');
    else onClose(); // the cart drawer opens with the added piece
  };

  const waText = encodeURIComponent(
    `Vanakkam Dhigaa Fashions! I'd like to check availability of ${product.name} (SKU: ${product.sku}, ${formatINR(price)})${variant?.size ? ` — option: ${variant.size}` : ''}.`
  );

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-overlay-title"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-overlay flex flex-col outline-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.28 }}
    >
      {/* blurred page behind */}
      <div
        className="absolute inset-0 bg-[#FFFDF9]/75 dark:bg-[#1B1512]/85 backdrop-blur-xl"
        onClick={onClose}
        aria-hidden
      />

      <div className="relative z-10 flex items-center justify-end px-4 pt-4 md:px-8 md:pt-6">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-ink hover:bg-ink/5"
        >
          Close <X className="w-4 h-4" aria-hidden />
        </button>
      </div>

      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-5xl flex-col items-center justify-center gap-6 px-4 pb-10 md:flex-row md:gap-12 md:px-10">
          {many && (
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous piece"
              className="hidden md:grid shrink-0 place-items-center w-12 h-12 rounded-full border border-ink/20 bg-surface-raised text-ink hover:border-gold hover:text-gold"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          <div className="flex w-full flex-col items-center md:flex-1">
            {/* visual */}
            <div className="relative w-[min(68vw,300px)] md:w-[320px]">
              <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                <motion.div
                  key={product.id + view}
                  custom={dir}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, x: dir * 60, y: mode === 'rail' ? 40 : 0, scale: 0.92 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, x: dir * -60, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                >
                  {mode === 'rail' ? (
                    <GarmentOnHanger
                      product={product}
                      imageUrl={shownImage}
                      sizes="320px"
                      priority
                    />
                  ) : (
                    <div className="relative aspect-[3/4] overflow-hidden rounded-t-full rounded-b-3xl border border-hairline shadow-float">
                      <Image
                        src={shownImage}
                        alt={product.name}
                        fill
                        sizes="320px"
                        className="object-cover object-top"
                        priority
                      />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* details */}
          <div className="w-full max-w-sm text-center md:text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">
              {product.category.name}
            </p>
            <h2
              id="product-overlay-title"
              className="mt-2 font-sans text-lg font-bold uppercase tracking-[0.12em] text-ink"
            >
              {product.name}
            </h2>
            <p className="mt-2 flex items-baseline justify-center gap-2 md:justify-start">
              <span className="text-lg text-ink">{formatINR(price)}</span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-sm text-ink-soft line-through">
                  {formatINR(product.compareAtPrice + (variant?.priceDelta || 0))}
                </span>
              )}
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              {product.fabric}
              {product.zariType ? ` · ${product.zariType}` : ''}
            </p>

            {hasBack && (
              <div
                className="mt-5 inline-flex rounded-full border border-ink/15 p-1"
                role="group"
                aria-label="Image view"
              >
                {['Front', 'Back'].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={view === i}
                    onClick={() => setView(i)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em]',
                      view === i ? 'bg-ink text-surface' : 'text-ink-soft'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {product.variants.length > 0 && (
              <fieldset className="mt-6">
                <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink-soft">
                  {product.variants.length > 1 ? 'Choose an option' : 'Option'}
                </legend>
                <div
                  role="radiogroup"
                  aria-label="Options"
                  className="flex flex-wrap justify-center gap-2 md:justify-start"
                >
                  {product.variants.map((v) => {
                    const selected = variant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setVariant(v);
                          setStatus('');
                        }}
                        className={cn(
                          'rounded-full border px-3.5 py-2 text-xs transition-colors duration-fast',
                          selected
                            ? 'border-ink bg-ink text-surface'
                            : 'border-ink/20 text-ink hover:border-gold'
                        )}
                      >
                        {variantLabel(v)}
                        {v.priceDelta > 0 && (
                          <span className={cn('ml-1', selected ? 'opacity-80' : 'text-ink-soft')}>
                            +{formatINR(v.priceDelta)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div className="mt-6 flex items-center justify-center gap-3 md:justify-start">
              <button
                type="button"
                onClick={handleAdd}
                disabled={unavailable}
                aria-disabled={needsChoice}
                className={cn(
                  'h-12 min-w-[220px] rounded-full px-6 text-xs font-bold uppercase tracking-[0.2em] transition-colors duration-fast',
                  unavailable
                    ? 'bg-ink/10 text-ink-soft'
                    : needsChoice
                    ? 'bg-ink/10 text-ink-soft hover:bg-ink/15'
                    : 'bg-espresso text-cream hover:bg-[#3C2F28] dark:bg-secondary dark:text-[#1B1512]'
                )}
              >
                {unavailable ? 'Out of stock' : needsChoice ? 'Select an option' : `Add to bag · ${formatINR(price)}`}
              </button>
              <WishlistButton product={product} />
            </div>
            <p className="mt-2 min-h-[1.25rem] text-xs text-[#8B1E2E]" role="status" aria-live="polite">
              {status}
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 md:justify-start">
              <a
                href={`${whatsappUrl(storeSettings)}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink underline decoration-gold underline-offset-4 hover:text-gold"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden /> Ask about availability
              </a>
              <Link
                href={`/products/${product.slug}`}
                onClick={onClose}
                className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink underline decoration-gold underline-offset-4 hover:text-gold"
              >
                Full details
              </Link>
            </div>

            {many && (
              <div className="mt-8 flex items-center justify-center gap-4 md:hidden">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous piece"
                  className="grid place-items-center w-12 h-12 rounded-full border border-ink/20 bg-surface-raised text-ink"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <span className="text-xs text-ink-soft">
                  {index + 1} / {list.length}
                </span>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next piece"
                  className="grid place-items-center w-12 h-12 rounded-full border border-ink/20 bg-surface-raised text-ink"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          {many && (
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next piece"
              className="hidden md:grid shrink-0 place-items-center w-12 h-12 rounded-full border border-ink/20 bg-surface-raised text-ink hover:border-gold hover:text-gold"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
