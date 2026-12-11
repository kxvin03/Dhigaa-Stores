import type { Metadata } from 'next';
import Link from 'next/link';
import PillButton from '@/components/home/primitives/PillButton';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

const SUGGESTIONS = [
  { href: '/shop', label: 'Shop all sarees' },
  { href: '/collections/bridal-wear', label: 'Bridal wear' },
  { href: '/custom-stitching', label: 'Custom stitching' },
  { href: '/track-order', label: 'Track an order' },
  { href: '/contact', label: 'Contact us' },
];

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <p className="font-script text-4xl text-secondary" aria-hidden="true">
        404
      </p>
      <h1 className="mt-3 font-serif text-3xl font-bold text-espresso dark:text-cream sm:text-4xl">
        This thread has come loose
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-primary dark:text-blush">
        The page you were looking for has moved or no longer exists. The saree may have found its home, but there are
        many more in the boutique.
      </p>
      <div className="mt-8">
        <PillButton href="/shop" variant="gold">
          Browse the collection
        </PillButton>
      </div>
      <nav aria-label="Popular pages" className="mt-10">
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-semibold uppercase tracking-widest">
          {SUGGESTIONS.map((s) => (
            <li key={s.href}>
              <Link href={s.href} className="text-primary underline-offset-4 hover:text-secondary hover:underline dark:text-blush">
                {s.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
