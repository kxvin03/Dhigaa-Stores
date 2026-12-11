import Image from 'next/image';
import Link from 'next/link';
import { spotlightTiles } from '@/data/storefront';

/** Two large image tiles, each with "Shop this" and "Shop all" buttons. */
export default function SpotlightTiles() {
  return (
    <section className="retail-container py-10 sm:py-14">
      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        {spotlightTiles.map((t) => (
          <article key={t.title} className="group relative aspect-[4/5] sm:aspect-[5/4] overflow-hidden bg-rt-soft">
            <Image
              src={t.image}
              alt={t.imageAlt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover transition-transform duration-slow ease-out-expo group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold">{t.title}</h3>
              <p className="mt-1 text-sm text-white/85">{t.text}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href={t.shopThis}
                  className="bg-white px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-black hover:bg-rt-soft transition-colors"
                >
                  Shop this
                </Link>
                <Link
                  href={t.shopAll}
                  className="border border-white px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-white hover:bg-white hover:text-black transition-colors"
                >
                  Shop all
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
