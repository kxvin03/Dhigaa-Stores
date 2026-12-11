'use client';

import { useCallback } from 'react';
import { useCart } from '@/context/CartContext';
import { CatalogProduct, CatalogVariant, priceFor } from '@/lib/catalog';

export type AddToBagResult = 'added' | 'needsOptions' | 'unavailable';

/**
 * Adds a catalog product to the existing cart (CartContext → localStorage → checkout).
 *
 * - Products with no variants (e.g. jewellery) are added directly.
 * - Products with exactly one variant use it.
 * - Products with several variants return `needsOptions` so the caller can open
 *   the product overlay and let the shopper choose — unless `useDefaultVariant`
 *   is set, which mirrors the product page default (first variant).
 */
export function useAddToBag() {
  const { addItem } = useCart();

  return useCallback(
    (
      product: CatalogProduct,
      variant?: CatalogVariant | null,
      opts?: { useDefaultVariant?: boolean }
    ): AddToBagResult => {
      if (product.stock <= 0) return 'unavailable';
      let chosen = variant ?? null;
      if (!chosen && product.variants.length > 0) {
        if (product.variants.length === 1 || opts?.useDefaultVariant) chosen = product.variants[0];
        else return 'needsOptions';
      }
      addItem({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        price: priceFor(product, chosen),
        imageUrl: product.image,
        fabric: product.fabric,
        variantId: chosen?.id ?? null,
        variantTitle: chosen?.size ?? null,
        size: chosen?.size ?? null,
        quantity: 1,
        stock: product.stock || 10,
        selectedAddOns: [],
      });
      return 'added';
    },
    [addItem]
  );
}
