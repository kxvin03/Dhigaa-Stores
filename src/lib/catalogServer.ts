import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { CATALOG_TAG, CATALOG_TTL } from './cacheTags';
import { getAttributeDefs, productSpecs } from './attributesServer';
import type { AttributeDef, ProductSpec, PublicBadge } from './attributes';

export { CATALOG_TAG };

/** Fields included with every public product. */
export const PUBLIC_PRODUCT_INCLUDE = {
  category: true,
  images: { orderBy: { displayOrder: 'asc' } },
  variants: true,
  badge: true,
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof PUBLIC_PRODUCT_INCLUDE }>;
export type PublicProduct = Omit<ProductWithRelations, 'costPrice' | 'attributesJson' | 'badge'> & {
  specs: ProductSpec[];
  badge: PublicBadge | null;
};

/**
 * The shopper-facing product: removes fields shoppers must never see (cost price
 * is confidential business data), turns parameter values into display specs and
 * keeps the card badge only while it is active.
 */
export function toPublicProduct(product: ProductWithRelations, defs: AttributeDef[]): PublicProduct {
  const { costPrice: _costPrice, attributesJson: _attributes, badge, ...rest } = product;
  return {
    ...rest,
    specs: productSpecs(product, defs),
    badge: badge && badge.isActive ? { label: badge.label, bgColor: badge.bgColor, textColor: badge.textColor } : null,
  };
}

/** Public versions of products, with the current parameter definitions. */
export async function toPublicProducts(products: ProductWithRelations[]): Promise<PublicProduct[]> {
  const defs = await getAttributeDefs();
  return products.map((p) => toPublicProduct(p, defs));
}

const readProductBySlug = unstable_cache(
  async (slug: string): Promise<PublicProduct | null> => {
    const product = await prisma.product.findFirst({
      where: { slug, isPublished: true },
      include: PUBLIC_PRODUCT_INCLUDE,
    });
    return product ? toPublicProduct(product, await getAttributeDefs()) : null;
  },
  ['product-by-slug-v2'],
  { tags: [CATALOG_TAG], revalidate: CATALOG_TTL }
);

/**
 * A published product by slug, or null. Cached across requests (Next data
 * cache) and deduplicated within one request (metadata + page).
 * Note: dates come back as ISO strings from the cache.
 */
export const getPublishedProductBySlug = cache((slug: string) => readProductBySlug(slug));

const readCollection = unstable_cache(
  async (slug: string) => {
    const category = await prisma.category.findUnique({ where: { slug } });
    const products = await prisma.product.findMany({
      where: { isPublished: true, category: { slug } },
      include: PUBLIC_PRODUCT_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 120,
    });
    return { category, products: await toPublicProducts(products) };
  },
  ['collection-v2'],
  { tags: [CATALOG_TAG], revalidate: CATALOG_TTL }
);

export const getCollection = cache((slug: string) => readCollection(slug));

/** Newest published products, used when a collection is still empty. */
export const getNewestProducts = unstable_cache(
  async (take: number) => {
    const products = await prisma.product.findMany({
      where: { isPublished: true },
      include: PUBLIC_PRODUCT_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take,
    });
    return toPublicProducts(products);
  },
  ['newest-products-v2'],
  { tags: [CATALOG_TAG], revalidate: CATALOG_TTL }
);

/** Slugs + update times for the sitemap. */
export const getSitemapEntries = unstable_cache(
  async () => {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.category.findMany({ select: { slug: true, createdAt: true } }),
    ]);
    return { products, categories };
  },
  ['sitemap-v1'],
  { tags: [CATALOG_TAG], revalidate: 3600 }
);
