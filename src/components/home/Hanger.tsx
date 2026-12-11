import React from 'react';
import Image from 'next/image';
import { CatalogProduct } from '@/lib/catalog';
import { cn } from '@/lib/utils';

/** Chrome hook + walnut hanger bar. */
export function HangerSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 92" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id="hanger-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A86A43" />
          <stop offset="0.55" stopColor="#7B4527" />
          <stop offset="1" stopColor="#5A2F18" />
        </linearGradient>
        <linearGradient id="hanger-chrome" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7d7d7d" />
          <stop offset="0.5" stopColor="#e9e9e9" />
          <stop offset="1" stopColor="#8a8a8a" />
        </linearGradient>
      </defs>
      {/* hook */}
      <path
        d="M100 40 V24 C100 16 110 14 110 7 C110 1 104 -1 99 1 C95 3 93 6 93 9"
        stroke="url(#hanger-chrome)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* bar */}
      <path
        d="M100 34 L10 76 Q2 80 6 86 Q8 89 14 89 L186 89 Q192 89 194 86 Q198 80 190 76 Z"
        fill="url(#hanger-wood)"
      />
      <path d="M14 82 L186 82" stroke="#00000022" strokeWidth="1.2" />
      <circle cx="100" cy="35" r="4.6" fill="#C9A35F" />
    </svg>
  );
}

/**
 * A product photo clipped into a draped-garment silhouette under a hanger.
 * TEMPORARY treatment until transparent garment cut-outs are supplied.
 */
export function GarmentOnHanger({
  product,
  imageUrl,
  sizes,
  className,
  priority,
}: {
  product: CatalogProduct;
  imageUrl?: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn('relative flex flex-col items-center', className)}>
      <HangerSvg className="relative z-10 w-[86%] drop-shadow-[0_6px_6px_rgba(0,0,0,0.25)]" />
      <div className="relative -mt-[13%] w-[94%]" style={{ aspectRatio: '3 / 4.3' }}>
        <div
          className="absolute inset-0 overflow-hidden shadow-card"
          style={{
            clipPath: 'polygon(9% 0, 91% 0, 100% 97%, 96% 100%, 4% 100%, 0 97%)',
          }}
        >
          <Image
            src={imageUrl || product.image}
            alt={product.name}
            fill
            sizes={sizes}
            priority={priority}
            draggable={false}
            className="object-cover object-top"
          />
          {/* shoulder shading + soft drape folds */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/15" />
          <div
            className="absolute inset-0 mix-blend-multiply opacity-40"
            style={{
              background:
                'repeating-linear-gradient(90deg, rgba(0,0,0,0) 0 18px, rgba(0,0,0,0.12) 22px, rgba(0,0,0,0) 30px)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
