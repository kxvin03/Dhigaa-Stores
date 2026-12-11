'use client';

import React, { Suspense, useMemo } from 'react';
import CollectionView from '@/components/storefront/CollectionView';
import { normalizeProduct } from '@/lib/catalog';
import type { CollectionCopy } from '@/data/collections';

export default function CollectionPageClient({
  meta,
  products,
  slug,
  isFallback = false,
}: {
  meta: CollectionCopy;
  products: any[];
  slug: string;
  /** True when the collection is empty and the newest products are shown instead. */
  isFallback?: boolean;
}) {
  const catalog = useMemo(() => products.map(normalizeProduct), [products]);

  return (
    // useSearchParams (filters in the URL) needs a Suspense boundary.
    <Suspense fallback={null}>
      <CollectionView
        title={meta.title}
        subtitle={meta.subtitle}
        description={meta.description}
        products={catalog}
        lockedCategory={isFallback ? undefined : slug}
        notice={isFallback ? 'This collection is being restocked. Here are our newest pieces in the meantime.' : undefined}
        breadcrumb={[
          { label: 'Home', href: '/' },
          { label: 'Shop', href: '/shop' },
          { label: meta.title },
        ]}
      />
    </Suspense>
  );
}
