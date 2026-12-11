'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreConfigContext';

/** Slim promo bar above the header. Messages are managed in Admin → CMS → Announcement ticker. */
export default function AnnouncementBar() {
  const { announcements } = useStoreSettings();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = announcements.length;

  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;
  const current = announcements[index % count];
  const step = (d: number) => setIndex((i) => (i + d + count) % count);
  const external = /^https?:/.test(current.link);

  return (
    <aside
      aria-label="Store announcements"
      className="bg-rt-announce text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="retail-container flex h-9 items-center justify-between gap-2">
        {count > 1 ? (
          <button type="button" onClick={() => step(-1)} aria-label="Previous announcement" className="p-1 opacity-80 hover:opacity-100">
            <ChevronLeft className="w-4 h-4" />
          </button>
        ) : (
          <span />
        )}

        <p className="flex-1 truncate text-center text-[12px] sm:text-[13px] tracking-wide">
          {current.link ? (
            external ? (
              <a href={current.link} target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">
                {current.text}
              </a>
            ) : (
              <Link href={current.link} className="hover:underline underline-offset-4">
                {current.text}
              </Link>
            )
          ) : (
            current.text
          )}
        </p>

        {count > 1 ? (
          <button type="button" onClick={() => step(1)} aria-label="Next announcement" className="p-1 opacity-80 hover:opacity-100">
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <span />
        )}
      </div>
    </aside>
  );
}
