'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Heart, Plus } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { CatalogProduct } from '@/lib/catalog';
import { useAddToBag } from '@/lib/addToBag';
import { cn } from '@/lib/utils';
import { useProductOverlay } from '../ProductOverlayContext';

/** Heart toggle bound to WishlistContext (persists in localStorage). */
export function WishlistButton({
  product,
  className,
  size = 'md',
  tabIndex,
}: {
  product: CatalogProduct;
  className?: string;
  size?: 'sm' | 'md';
  tabIndex?: number;
}) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const on = isInWishlist(product.id);
  return (
    <button
      type="button"
      tabIndex={tabIndex}
      aria-pressed={on}
      aria-label={on ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist({
          productId: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          imageUrl: product.image,
          category: product.category.name,
        });
      }}
      className={cn(
        'grid place-items-center rounded-full bg-white/95 text-[#8B1E2E] shadow-sm ring-1 ring-black/5 transition-transform duration-fast hover:scale-110 active:scale-95',
        size === 'sm' ? 'w-9 h-9' : 'w-11 h-11',
        className
      )}
    >
      <Heart
        className={cn('w-4 h-4 transition-colors', on && 'fill-[#8B1E2E]')}
        strokeWidth={on ? 2 : 1.8}
      />
    </button>
  );
}

/**
 * "+" add-to-bag. Adds directly when the product has 0–1 options, otherwise
 * opens the product overlay so the shopper picks a valid option.
 */
export function AddButton({
  product,
  className,
  size = 'md',
  tone = 'dark',
  tabIndex,
  list,
}: {
  product: CatalogProduct;
  className?: string;
  size?: 'sm' | 'md';
  tone?: 'dark' | 'light';
  tabIndex?: number;
  /** Optional list for prev/next inside the overlay. */
  list?: CatalogProduct[];
}) {
  const add = useAddToBag();
  const overlay = useProductOverlay();
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const unavailable = product.stock <= 0;
  const needsChoice = product.variants.length > 1;

  return (
    <button
      type="button"
      tabIndex={tabIndex}
      disabled={unavailable}
      aria-label={
        unavailable
          ? `${product.name} is out of stock`
          : needsChoice
          ? `Choose options for ${product.name}`
          : `Add ${product.name} to bag`
      }
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const res = add(product);
        if (res === 'needsOptions') {
          const l = list && list.some((p) => p.id === product.id) ? list : [product];
          overlay.open(l, l.findIndex((p) => p.id === product.id), {
            returnFocus: e.currentTarget,
          });
        } else if (res === 'added') {
          setDone(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setDone(false), 1400);
        }
      }}
      className={cn(
        'grid place-items-center rounded-full shadow-md transition-transform duration-fast hover:scale-110 active:scale-90 disabled:opacity-40 disabled:pointer-events-none',
        tone === 'dark'
          ? 'bg-[#1B1512] text-white ring-2 ring-white/90'
          : 'bg-white text-[#1B1512] ring-1 ring-black/10',
        size === 'sm' ? 'w-9 h-9' : 'w-12 h-12',
        className
      )}
    >
      {done ? <Check className="w-4 h-4" /> : <Plus className="w-5 h-5" />}
    </button>
  );
}
