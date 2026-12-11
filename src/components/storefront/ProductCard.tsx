'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Eye } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { FALLBACK_PRODUCT_IMAGE, type CatalogProduct } from '@/lib/catalog';
import { cn } from '@/lib/utils';
import PriceBlock from './PriceBlock';

export interface ProductCardProps {
  product: CatalogProduct;
  onQuickView?: (product: CatalogProduct) => void;
  /** Set for cards above the fold so their image loads first. */
  priority?: boolean;
}

/**
 * Retail product card: 3:4 image (second image on hover), Sale / Sold out badge,
 * wishlist heart, Quick view, name and price with "Save X%".
 */
export default function ProductCard({ product, onQuickView, priority }: ProductCardProps) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const inWish = isInWishlist(product.id);
  const soldOut = product.stock <= 0;
  const onSale = product.discountPercent != null && product.discountPercent > 0;
  // A dead image URL falls back to the default photo instead of leaving a blank card.
  const [mainSrc, setMainSrc] = useState(product.image);
  const [hoverBroken, setHoverBroken] = useState(false);
  const hoverImage = hoverBroken ? undefined : product.images[1]?.url;
  const href = `/products/${product.slug}`;
  // Parameters the admin chose to show on cards (Admin → Parameters & Badges), at most two.
  // A Yes/No parameter reads as its name when Yes ("Blouse included") and is left out when No.
  const cardSpecText = product.specs
    .filter((s) => s.showOnCard)
    .map((s) => (s.type === 'BOOLEAN' ? (s.value === 'Yes' ? s.label : null) : s.value))
    .filter(Boolean)
    .slice(0, 2)
    .join(' · ');

  const handleWishlist = () =>
    toggleWishlist({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      imageUrl: product.image,
      category: product.category.name,
    });

  return (
    <div className="group relative flex flex-col">
      <div className="relative aspect-[3/4] overflow-hidden bg-rt-soft">
        {/* The image link and the buttons are siblings: buttons can't sit inside a link. */}
        <Link href={href} className="absolute inset-0" tabIndex={-1} aria-hidden="true">
          <Image
            src={mainSrc}
            alt={product.name}
            fill
            priority={priority}
            onError={() => mainSrc !== FALLBACK_PRODUCT_IMAGE && setMainSrc(FALLBACK_PRODUCT_IMAGE)}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={cn(
              'object-cover object-top transition-[opacity,transform] duration-slow ease-out-expo group-hover:scale-[1.03]',
              hoverImage && 'group-hover:opacity-0'
            )}
          />
          {hoverImage && (
            <Image
              src={hoverImage}
              alt=""
              fill
              onError={() => setHoverBroken(true)}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover object-top opacity-0 transition-opacity duration-slow group-hover:opacity-100"
            />
          )}
        </Link>

        {(soldOut || onSale || product.badge) && (
          <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
            {/* The admin's card badge first, then Sale / Sold out; at most two labels. */}
            {product.badge && (
              <span
                className="px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
                style={{ backgroundColor: product.badge.bgColor, color: product.badge.textColor }}
              >
                {product.badge.label}
              </span>
            )}
            {(soldOut || onSale) && (
              <span
                className={cn(
                  'px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white',
                  soldOut ? 'bg-rt-bg !text-rt-text border border-line' : 'bg-rt-badge'
                )}
              >
                {soldOut ? 'Sold out' : 'Sale'}
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={inWish ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={inWish}
          className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-rt-text shadow-sm transition-colors hover:text-rt-muted dark:bg-rt-bg/90"
        >
          <Heart className={cn('h-4 w-4', inWish && 'fill-rt-text')} />
        </button>

        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view: ${product.name}`}
            className={cn(
              'absolute inset-x-2.5 bottom-2.5 flex items-center justify-center gap-1.5 bg-white/95 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-rt-text shadow-sm transition-all duration-base hover:bg-rt-btn hover:text-rt-btn-text dark:bg-rt-bg/95',
              // Always visible on touch screens; slides up on hover/focus elsewhere.
              '[@media(hover:hover)]:translate-y-3 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:translate-y-0 [@media(hover:hover)]:focus-visible:opacity-100'
            )}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden />
            Quick view
          </button>
        )}
      </div>

      <div className="pt-3 space-y-1.5">
        <Link href={href} className="block">
          <h3 className="line-clamp-2 text-[13px] sm:text-sm leading-snug text-rt-text hover:text-rt-muted transition-colors">
            {product.name}
          </h3>
        </Link>
        {cardSpecText && <p className="line-clamp-1 text-[11px] text-rt-muted">{cardSpecText}</p>}
        <PriceBlock price={product.price} compareAtPrice={product.compareAtPrice} />
        {!soldOut && product.stock <= 3 && (
          <p className="text-[11px] font-medium text-rt-save">Only {product.stock} left</p>
        )}
      </div>
    </div>
  );
}
