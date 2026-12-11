'use client';

import { useEffect, useState } from 'react';
import { CatalogProduct, normalizeProduct } from '@/lib/catalog';

export type CatalogStatus = 'loading' | 'ready' | 'empty' | 'error';

let cache: Promise<CatalogProduct[]> | null = null;

export function fetchCatalog(): Promise<CatalogProduct[]> {
  if (!cache) {
    cache = fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error(`Catalog request failed (${res.status})`);
        return res.json();
      })
      .then((data) =>
        Array.isArray(data?.products) ? (data.products as any[]).map(normalizeProduct) : []
      )
      .catch((err) => {
        cache = null; // allow a retry on the next mount
        throw err;
      });
  }
  return cache;
}

/** Fetches the published catalog once per page load and shares it between sections. */
export function useCatalog() {
  const [state, setState] = useState<{ products: CatalogProduct[]; status: CatalogStatus }>({
    products: [],
    status: 'loading',
  });

  useEffect(() => {
    let alive = true;
    fetchCatalog()
      .then((products) => {
        if (alive) setState({ products, status: products.length ? 'ready' : 'empty' });
      })
      .catch((err) => {
        console.error(err);
        if (alive) setState({ products: [], status: 'error' });
      });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
