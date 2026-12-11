import Link from 'next/link';
import { brandIntro } from '@/data/storefront';

export default function BrandIntro() {
  return (
    <section className="retail-container py-12 sm:py-16 text-center">
      <h2 className="section-title mx-auto max-w-2xl">{brandIntro.title}</h2>
      <p className="mx-auto mt-4 max-w-3xl text-sm sm:text-base leading-relaxed text-rt-text/75">{brandIntro.text}</p>
      <Link
        href={brandIntro.link.href}
        className="mt-5 inline-block text-xs font-semibold uppercase tracking-[0.18em] text-rt-text underline underline-offset-4 hover:text-rt-muted"
      >
        {brandIntro.link.label}
      </Link>
    </section>
  );
}
