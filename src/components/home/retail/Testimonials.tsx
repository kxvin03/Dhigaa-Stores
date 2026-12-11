import { Quote } from 'lucide-react';
import { testimonials } from '@/data/storefront';

/** Customer quotes. Hidden by default (Admin → CMS) until real reviews replace the placeholders. */
export default function Testimonials() {
  return (
    <section className="retail-container py-12 sm:py-16" aria-labelledby="customer-love">
      <h2 id="customer-love" className="section-title text-center">
        Customer love
      </h2>
      {testimonials.isSample && (
        <p className="mt-2 text-center text-xs text-rt-text/50">Sample reviews: replace in src/data/storefront.ts</p>
      )}
      <ul className="mt-8 grid gap-6 md:grid-cols-3">
        {testimonials.items.map((t, i) => (
          <li key={i} className="border border-line p-6">
            <Quote className="h-6 w-6 text-rt-muted" aria-hidden />
            <blockquote className="mt-3 text-sm leading-relaxed text-rt-text/80">{t.quote}</blockquote>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-rt-text">
              {t.name}
              <span className="font-normal normal-case tracking-normal text-rt-text/50"> · {t.place}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
