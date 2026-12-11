import type { MetadataRoute } from 'next';
import { getSitemapEntries } from '@/lib/catalogServer';
import { SITE_URL } from '@/lib/seo';

// Rebuilt at most hourly (and whenever an admin edits the catalogue).
export const revalidate = 3600;

const STATIC_ROUTES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, changeFrequency: 'daily' },
  { path: '/shop', priority: 0.9, changeFrequency: 'daily' },
  { path: '/bridal-booking', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/custom-stitching', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/live-video-shopping', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/home-trial', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/gift-finder', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/our-weavers', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/visit-store', priority: 0.6, changeFrequency: 'yearly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/faq', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/track-order', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/shipping-and-returns', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/privacy-policy', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.2, changeFrequency: 'yearly' },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticEntries = STATIC_ROUTES.map((r) => ({
    url: `${SITE_URL}${r.path === '/' ? '' : r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  try {
    const { products, categories } = await getSitemapEntries();
    return [
      ...staticEntries,
      ...categories.map((c) => ({
        url: `${SITE_URL}/collections/${c.slug}`,
        lastModified: new Date(c.createdAt),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      })),
      ...products.map((p) => ({
        url: `${SITE_URL}/products/${p.slug}`,
        lastModified: new Date(p.updatedAt),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      })),
    ];
  } catch (error) {
    // A DB hiccup must not take the sitemap down; serve the static pages.
    console.error('Sitemap: could not load catalogue', error);
    return staticEntries;
  }
}
