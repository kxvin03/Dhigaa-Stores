import React, { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { moods } from '@/data/home';
import { CatalogProduct } from '@/lib/catalog';
import { CatalogStatus } from '@/hooks/useCatalog';
import SectionHeading from './primitives/SectionHeading';
import { CatalogNote, SkeletonRow } from './primitives/StateNote';

/** Gopuram arch outline in objectBoundingBox units (0..1). */
const ARCH =
  'M0,1 L0,0.4 L0.05,0.4 L0.05,0.35 L0.12,0.35 C0.12,0.22 0.36,0.2 0.44,0.08 Q0.5,0.01 0.56,0.08 C0.64,0.2 0.88,0.22 0.88,0.35 L0.95,0.35 L0.95,0.4 L1,0.4 L1,1 Z';

function ArchDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        <clipPath id="gopuram-arch" clipPathUnits="objectBoundingBox">
          <path d={ARCH} />
        </clipPath>
      </defs>
    </svg>
  );
}

/** 2 · Arched category gallery ("six moods"). */
export default function MoodArches({
  products,
  status,
}: {
  products: CatalogProduct[];
  status: CatalogStatus;
}) {
  const categories = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; image: string; count: number }>();
    for (const p of products) {
      const c = p.category;
      const existing = map.get(c.slug);
      if (existing) existing.count++;
      else
        map.set(c.slug, {
          slug: c.slug,
          name: c.name,
          image: moods.imageOverrides[c.slug] || c.image || p.image,
          count: 1,
        });
    }
    const ordered = moods.order.map((s) => map.get(s)).filter(Boolean) as {
      slug: string;
      name: string;
      image: string;
      count: number;
    }[];
    // include any new categories not yet in the configured order
    map.forEach((v, k) => {
      if (!moods.order.includes(k)) ordered.push(v);
    });
    return ordered.slice(0, 6);
  }, [products]);

  return (
    <section aria-labelledby="moods-title" className="bg-surface py-[var(--section-y)]">
      <ArchDefs />
      <div className="section-shell">
        <SectionHeading
          id="moods-title"
          eyebrow={moods.eyebrow}
          lead={moods.lead}
          accent={moods.accent}
          note={moods.note}
        />

        <div className="mt-14 md:mt-16">
          {status === 'loading' && (
            <SkeletonRow count={6} itemClassName="w-[150px] md:w-[180px] aspect-[3/4.4]" />
          )}
          <CatalogNote status={status} />
          {status === 'ready' && (
            <ul
              className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-5 overflow-x-auto px-[var(--gutter)] pb-6 pt-4 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-6 lg:overflow-visible lg:px-0"
              aria-label="Shop by collection"
            >
              {categories.map((c) => (
                <li key={c.slug} className="w-[42%] shrink-0 snap-start sm:w-[30%] lg:w-auto">
                  <Link
                    href={`/collections/${c.slug}`}
                    className="group block rounded-xl text-center focus-visible:outline-offset-8"
                  >
                    <div className="relative mx-auto transition-transform duration-slow ease-out-expo group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
                      {/* finial */}
                      <svg
                        viewBox="0 0 20 34"
                        aria-hidden
                        className="mx-auto -mb-[2px] block h-7 w-4 text-secondary"
                      >
                        <path d="M10 0 L12 6 L10 8 L8 6 Z" fill="currentColor" />
                        <circle cx="10" cy="12" r="3.2" fill="currentColor" />
                        <path d="M6 18 Q10 14 14 18 L13 22 L7 22 Z" fill="currentColor" />
                        <rect x="9.2" y="22" width="1.6" height="12" fill="currentColor" />
                      </svg>
                      <div className="relative aspect-[3/4.4] w-full drop-shadow-[0_18px_22px_rgba(43,33,28,0.22)] transition-[filter] duration-slow group-hover:drop-shadow-[0_22px_30px_rgba(184,146,74,0.45)]">
                        <div className="absolute inset-0 bg-secondary" style={{ clipPath: 'url(#gopuram-arch)' }} />
                        <div
                          className="absolute inset-[3px] overflow-hidden bg-cream"
                          style={{ clipPath: 'url(#gopuram-arch)' }}
                        >
                          <Image
                            src={c.image}
                            alt=""
                            fill
                            sizes="(min-width:1024px) 200px, 42vw"
                            className="object-cover transition-transform duration-[1200ms] ease-out-expo group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
                        </div>
                        {/* inner gold line */}
                        <svg
                          viewBox="0 0 1 1"
                          preserveAspectRatio="none"
                          aria-hidden
                          className="pointer-events-none absolute inset-[9px] h-[calc(100%-18px)] w-[calc(100%-18px)]"
                        >
                          <path
                            d={ARCH}
                            fill="none"
                            stroke="#E6C687"
                            strokeWidth="1"
                            vectorEffect="non-scaling-stroke"
                            opacity="0.9"
                          />
                        </svg>
                      </div>
                    </div>
                    <span className="mt-5 block text-xs font-semibold uppercase tracking-[0.26em] text-ink">
                      {c.name}
                    </span>
                    <span className="mt-1 block text-xs text-ink-soft">
                      {c.count} {c.count === 1 ? 'piece' : 'pieces'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
