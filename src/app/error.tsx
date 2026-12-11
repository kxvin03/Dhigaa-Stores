'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import PillButton from '@/components/home/primitives/PillButton';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="font-serif text-3xl font-bold text-espresso dark:text-cream sm:text-4xl">Something went wrong</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-primary dark:text-blush">
        We couldn&rsquo;t load this page. Please try again. If it keeps happening, message us on WhatsApp and we&rsquo;ll
        help you straight away.
      </p>
      {error.digest && (
        <p className="mt-2 text-[11px] text-primary/70 dark:text-blush/70">Reference: {error.digest}</p>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <PillButton onClick={() => reset()} variant="gold">
          Try again
        </PillButton>
        <Link href="/" className="text-xs font-semibold uppercase tracking-widest text-primary hover:text-secondary dark:text-blush">
          Back to home
        </Link>
      </div>
    </section>
  );
}
