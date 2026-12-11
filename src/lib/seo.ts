import type { Metadata } from 'next';

/** Public site origin with no trailing slash, e.g. https://dhigaafashions.com */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://dhigaafashions.com').replace(/\/+$/, '');
export const SITE_NAME = 'Dhigaa Fashions';

/** Absolute URL for a site path ("/shop" -> "https://…/shop"); absolute URLs pass through. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

/**
 * Metadata for a page: unique title + description, canonical URL, and matching
 * Open Graph / Twitter tags. The root layout adds " | Dhigaa Fashions" to titles.
 */
export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  noIndex?: boolean;
}): Metadata {
  const url = absoluteUrl(opts.path);
  const images = opts.image ? [{ url: absoluteUrl(opts.image), alt: opts.title }] : undefined;
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      title: `${opts.title} | ${SITE_NAME}`,
      description: opts.description,
      url,
      siteName: SITE_NAME,
      locale: 'en_IN',
      type: 'website',
      ...(images ? { images } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${opts.title} | ${SITE_NAME}`,
      description: opts.description,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
    ...(opts.noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Plain-text description of at most `max` characters, cut at a word boundary. */
export function summarize(text: string | null | undefined, max = 158): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length)}…`;
}

/**
 * Serializes JSON-LD for a <script> tag. `<` is escaped so text from the DB or
 * admin settings (e.g. "</script>") can't break out of the tag.
 */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(new RegExp('\\u2028', 'g'), '\\u2028')
    .replace(new RegExp('\\u2029', 'g'), '\\u2029');
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
