import React from 'react';
import Link from 'next/link';
import { CatalogStatus } from '@/hooks/useCatalog';
import { cn } from '@/lib/utils';

/** Reserved-size skeleton row while the catalogue loads. */
export function SkeletonRow({
  count = 5,
  className,
  itemClassName,
}: {
  count?: number;
  className?: string;
  itemClassName?: string;
}) {
  return (
    <div className={cn('flex justify-center gap-4 overflow-hidden', className)} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn('shrink-0 rounded-3xl bg-ink/5 animate-pulse', itemClassName)}
          style={{ animationDelay: `${i * 120}ms` }}
        />
      ))}
    </div>
  );
}

/** Quiet empty / error message so a section never renders blank. */
export function CatalogNote({ status, className }: { status: CatalogStatus; className?: string }) {
  if (status === 'loading' || status === 'ready') return null;
  return (
    <div
      role="status"
      className={cn(
        'mx-auto max-w-md rounded-2xl border border-hairline bg-surface-raised px-6 py-8 text-center',
        className
      )}
    >
      <p className="font-serif text-lg text-ink">
        {status === 'error' ? 'We couldn’t load the collection just now.' : 'This collection is being updated.'}
      </p>
      <p className="mt-2 text-sm text-ink-soft">
        {status === 'error' ? 'Please refresh the page, or ' : 'In the meantime, '}
        <Link href="/shop" className="underline decoration-gold underline-offset-4 hover:text-gold">
          browse all creations
        </Link>
        .
      </p>
    </div>
  );
}
