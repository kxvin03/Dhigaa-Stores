'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, Minus, Plus, BadgePercent } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useDialog } from '@/hooks/useDialog';
import { type CatalogProduct, type CatalogVariant, priceFor, productDetailRows, variantLabel } from '@/lib/catalog';
import { cn } from '@/lib/utils';
import { offer } from '@/data/storefront';
import PriceBlock from './PriceBlock';

interface QuickViewModalProps {
  product: CatalogProduct;
  onClose: () => void;
}

/** Product summary in a dialog: gallery, price, offer, options, quantity and Add to cart. */
export default function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { addItem } = useCart();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [imageIndex, setImageIndex] = useState(0);
  const [variant, setVariant] = useState<CatalogVariant | null>(product.variants[0] ?? null);
  const [quantity, setQuantity] = useState(1);

  useDialog(true, onClose, dialogRef);

  const price = priceFor(product, variant);
  const compareAt = product.compareAtPrice != null ? product.compareAtPrice + (variant?.priceDelta || 0) : null;
  const soldOut = product.stock <= 0;
  const maxQty = Math.max(1, Math.min(product.stock || 1, 10));
  const image = product.images[imageIndex] ?? product.images[0];

  const specs = productDetailRows(product);

  const handleAdd = () => {
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price,
      imageUrl: product.image,
      fabric: product.fabric,
      variantId: variant?.id ?? null,
      variantTitle: variant?.size ?? null,
      size: variant?.size ?? null,
      quantity,
      stock: product.stock || 10,
      selectedAddOns: [],
    });
    onClose(); // the cart drawer opens on add
  };

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center p-3 sm:p-6">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} aria-hidden />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        className="relative z-10 grid max-h-[92vh] w-full max-w-4xl grid-cols-1 overflow-y-auto bg-white shadow-2xl dark:bg-rt-bg md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center bg-white/90 text-rt-text hover:text-rt-muted dark:bg-rt-bg/90"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Gallery */}
        <div className="bg-rt-soft">
          <div className="relative aspect-[3/4]">
            <Image src={image.url} alt={image.alt} fill sizes="(max-width: 768px) 100vw, 450px" className="object-cover object-top" />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto p-2 no-scrollbar">
              {product.images.map((img, i) => (
                <button
                  key={img.url + i}
                  type="button"
                  onClick={() => setImageIndex(i)}
                  aria-label={`Show image ${i + 1}`}
                  aria-pressed={i === imageIndex}
                  className={cn('relative h-16 w-12 shrink-0 border', i === imageIndex ? 'border-rt-text' : 'border-transparent opacity-70')}
                >
                  <Image src={img.url} alt="" fill sizes="48px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-4 p-6 md:p-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-rt-text/60">{product.category.name}</p>
            <h2 id="quick-view-title" className="mt-1 font-serif text-xl md:text-2xl font-semibold text-rt-text">
              {product.name}
            </h2>
            {product.sku && <p className="mt-1 text-xs text-rt-text/50">SKU: {product.sku}</p>}
          </div>

          <div>
            <PriceBlock price={price} compareAtPrice={compareAt} size="lg" />
            <p className="mt-1 text-xs text-rt-text/60">
              Tax included.{' '}
              <Link href="/shipping-and-returns" className="underline underline-offset-2 hover:text-rt-muted">
                Shipping
              </Link>{' '}
              calculated at checkout.
            </p>
          </div>

          <div className="flex gap-3 border border-dashed border-line bg-rt-soft p-3">
            <BadgePercent className="h-5 w-5 shrink-0 text-rt-save" aria-hidden />
            <div className="text-xs">
              <p className="font-semibold text-rt-text">{offer.title}</p>
              <p className="mt-0.5 text-rt-text/70">{offer.text}</p>
            </div>
          </div>

          {product.variants.length > 1 && (
            <fieldset>
              <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-rt-text">
                {product.variants.some((v) => v.size) ? 'Size' : 'Option'}: <span className="font-normal normal-case">{variant ? variantLabel(variant) : ''}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariant(v)}
                    aria-pressed={variant?.id === v.id}
                    className={cn(
                      'min-w-[3rem] border px-3 py-2 text-xs transition-colors',
                      variant?.id === v.id ? 'border-rt-btn bg-rt-btn text-rt-btn-text' : 'border-line text-rt-text hover:border-rt-text'
                    )}
                  >
                    {variantLabel(v)}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="flex items-stretch gap-3">
            <div className="flex items-center border border-line">
              <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-11 w-10 place-items-center text-rt-text" aria-label="Decrease quantity">
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-8 text-center text-sm text-rt-text" aria-live="polite">{quantity}</span>
              <button type="button" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} className="grid h-11 w-10 place-items-center text-rt-text" aria-label="Increase quantity">
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <button type="button" onClick={handleAdd} disabled={soldOut} className="btn-solid flex-1">
              {soldOut ? 'Sold out' : 'Add to cart'}
            </button>
          </div>

          {specs.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-line pt-4 text-xs">
              {specs.map(([k, v]) => (
                <React.Fragment key={k}>
                  <dt className="font-semibold text-rt-text">{k}</dt>
                  <dd className="text-rt-text/70">{v}</dd>
                </React.Fragment>
              ))}
            </dl>
          )}

          <Link href={`/products/${product.slug}`} onClick={onClose} className="text-xs font-semibold uppercase tracking-[0.14em] text-rt-text underline underline-offset-4 hover:text-rt-muted">
            View full details
          </Link>
        </div>
      </div>
    </div>
  );
}
