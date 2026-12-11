'use client';

import React, { Suspense } from 'react';
import CollectionView from '@/components/storefront/CollectionView';
import { useCatalog } from '@/hooks/useCatalog';

function ShopContent() {
  const { products, status } = useCatalog();

  return (
    <>
      <CollectionView
        title="Shop all"
        subtitle="Handwoven in Tamil Nadu"
        products={products}
        loading={status === 'loading'}
        breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Shop all' }]}
      />
      {status === 'error' && (
        <p className="retail-container -mt-6 pb-10 text-center text-sm text-rt-save">
          We couldn’t load the catalogue. Please refresh the page.
        </p>
      )}
    </>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] grid place-items-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-rt-text border-t-transparent" />
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
