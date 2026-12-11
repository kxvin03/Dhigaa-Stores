'use client';

import React, { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/catalog';

/** next/image that swaps to `fallback` when the source fails to load (e.g. a deleted stock photo). */
export default function FallbackImage({ src, fallback = FALLBACK_PRODUCT_IMAGE, alt, ...rest }: ImageProps & { fallback?: string }) {
  const [current, setCurrent] = useState(src);
  return (
    <Image
      {...rest}
      alt={alt}
      src={current}
      onError={() => current !== fallback && setCurrent(fallback)}
    />
  );
}
