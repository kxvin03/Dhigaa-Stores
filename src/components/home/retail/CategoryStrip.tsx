'use client';

import React, { useMemo } from 'react';
import FallbackImage from '@/components/storefront/FallbackImage';
import Link from 'next/link';
import type { CatalogProduct } from '@/lib/catalog';
import type { CatalogStatus } from '@/hooks/useCatalog';
import { categoryOrder } from '@/data/storefront';

/** "Shop by category" tiles, built from the categories that have published products. */
export default function CategoryStrip({ products, status }: { products: CatalogProduct[]; status: CatalogStatus }) {
  const categories = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; image: string; count: number }>();
    for (const p of products) {
      const c = map.get(p.category.slug);
      if (c) c.count++;
      else map.set(p.category.slug, { slug: p.category.slug, name: p.category.name, image: p.category.image || p.image, count: 1 });
    }
    const rank = (slug: string) => {
      const i = categoryOrder.indexOf(slug);
      return i === -1 ? categoryOrder.length : i;
    };
    return Array.from(map.values()).sort((a, b) => rank(a.slug) - rank(b.slug));
  }, [products]);

  if (status !== 'loading' && categories.length === 0) return null;

  return (
    <section className="retail-container py-10 sm:py-12" aria-labelledby="shop-by-category">
      <h2 id="shop-by-category" className="section-title mb-6 text-center">
        Shop by category
      </h2>
      <ul className="-mx-4 flex gap-4 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-6 sm:overflow-visible sm:px-0">
        {status === 'loading'
          ? Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="w-[38%] shrink-0 sm:w-[calc(33.333%-1rem)] lg:w-[calc(16.666%-1.25rem)]">
                <div className="aspect-square animate-pulse rounded-full bg-rt-soft" />
              </li>
            ))
          : categories.map((c) => (
              <li key={c.slug} className="w-[38%] shrink-0 sm:w-[calc(33.333%-1rem)] lg:w-[calc(16.666%-1.25rem)]">
                <Link href={`/collections/${c.slug}`} className="group block text-center">
                  <span className="relative block aspect-square overflow-hidden rounded-full border border-line bg-rt-soft">
                    <FallbackImage
                      src={c.image}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 38vw, (max-width: 1024px) 30vw, 200px"
                      className="object-cover transition-transform duration-slow group-hover:scale-105"
                    />
                  </span>
                  <span className="mt-3 block text-sm font-medium text-rt-text group-hover:text-rt-muted">{c.name}</span>
                  <span className="block text-xs text-rt-text/50">
                    {c.count} {c.count === 1 ? 'product' : 'products'}
                  </span>
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}
