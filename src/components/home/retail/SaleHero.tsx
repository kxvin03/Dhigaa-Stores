'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { heroSlides } from '@/data/storefront';
import { cn } from '@/lib/utils';

/** Full-width promo banner slider. Auto-advances unless the shopper hovers, focuses or prefers reduced motion. */
export default function SaleHero() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = heroSlides.length;

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(t);
  }, [count, paused]);

  const go = (d: number) => setIndex((i) => (i + d + count) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers"
      className="relative overflow-hidden bg-rt-announce"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative aspect-[4/5] sm:aspect-[16/9] lg:aspect-auto lg:h-[min(72vh,720px)]">
        {heroSlides.map((s, i) => (
          <div
            key={s.title}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== index}
            className={cn('absolute inset-0 transition-opacity duration-700', i === index ? 'opacity-100' : 'opacity-0 pointer-events-none')}
          >
            <Image src={s.image} alt={s.imageAlt} fill priority={i === 0} sizes="100vw" className="object-cover" />
            <div
              className={cn(
                'absolute inset-0',
                s.align === 'right'
                  ? 'bg-gradient-to-l from-black/65 via-black/25 to-transparent'
                  : s.align === 'center'
                    ? 'bg-black/40'
                    : 'bg-gradient-to-r from-black/65 via-black/25 to-transparent',
                'max-sm:bg-gradient-to-t max-sm:from-black/75 max-sm:via-black/20 max-sm:to-transparent'
              )}
            />
            <div
              className={cn(
                'retail-container absolute inset-0 flex items-end pb-14 sm:items-center sm:pb-0',
                s.align === 'right' && 'sm:justify-end',
                s.align === 'center' && 'sm:justify-center sm:text-center'
              )}
            >
              <div className="max-w-lg text-white">
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-white/85">{s.eyebrow}</p>
                <h2 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight">{s.title}</h2>
                <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed">{s.text}</p>
                <Link
                  href={s.cta.href}
                  tabIndex={i === index ? undefined : -1}
                  className="mt-6 inline-flex items-center justify-center bg-white px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-black transition-colors hover:bg-rt-soft"
                >
                  {s.cta.label}
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 place-items-center w-11 h-11 rounded-full bg-white/85 text-black hover:bg-white sm:grid"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 place-items-center w-11 h-11 rounded-full bg-white/85 text-black hover:bg-white sm:grid"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-2">
            {heroSlides.map((s, i) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                className={cn('h-1.5 rounded-full transition-all', i === index ? 'w-7 bg-white' : 'w-1.5 bg-white/55')}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
