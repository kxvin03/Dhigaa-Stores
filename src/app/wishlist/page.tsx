'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, X } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { formatINR } from '@/lib/currency';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/catalog';
import PillButton from '@/components/home/primitives/PillButton';

export default function WishlistPage() {
  const { wishlist, removeFromWishlist } = useWishlist();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <span className="text-xs uppercase tracking-widest text-secondary font-bold">Saved for later</span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-espresso dark:text-cream">Your Wishlist</h1>
        <p className="text-sm text-primary dark:text-blush">
          {wishlist.length === 0
            ? 'Tap the heart on any saree to keep it here.'
            : `${wishlist.length} ${wishlist.length === 1 ? 'piece' : 'pieces'} saved on this device.`}
        </p>
      </div>

      {wishlist.length === 0 ? (
        <div className="flex flex-col items-center gap-6 py-10">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-secondary/15 text-secondary">
            <Heart className="h-7 w-7" />
          </div>
          <PillButton href="/shop" variant="gold">
            Browse the collection
          </PillButton>
        </div>
      ) : (
        <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {wishlist.map((item) => (
            <li
              key={item.productId}
              className="relative overflow-hidden rounded-2xl border border-secondary/20 bg-white dark:bg-[#241A15] shadow-sm"
            >
              <button
                onClick={() => removeFromWishlist(item.productId)}
                aria-label={`Remove ${item.name} from wishlist`}
                className="absolute top-2 right-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-espresso shadow hover:text-[#8B1E2E]"
              >
                <X className="h-4 w-4" />
              </button>
              <Link href={`/products/${item.slug}`} className="block">
                <div className="relative aspect-[3/4] bg-cream">
                  <Image
                    src={item.imageUrl || FALLBACK_PRODUCT_IMAGE}
                    alt={item.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="p-3 space-y-1">
                  <p className="font-serif text-sm font-semibold text-espresso dark:text-cream line-clamp-2">{item.name}</p>
                  <p className="text-sm font-bold text-espresso dark:text-cream">{formatINR(item.price)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
