/**
 * Server-side store tools for the assistant (catalog, product details, shipping,
 * coupons). Both engines call these; the Claude engine wraps them as tools.
 * Never returns cost prices, customer details or unpublished products.
 */
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { CATALOG_TAG, CATALOG_TTL } from '@/lib/cacheTags';
import { PUBLIC_PRODUCT_INCLUDE, getPublishedProductBySlug, toPublicProducts } from '@/lib/catalogServer';
import { normalizeProduct, type CatalogProduct } from '@/lib/catalog';
import { calculateShipping, type StoreSettings } from '@/lib/storeConfigShared';
import { evaluateCoupon } from '@/lib/coupons';
import { rateLimit } from '@/lib/rateLimit';
import { formatINR } from '@/lib/currency';
import { productFacts, searchCatalog, type ProductQuery } from './search';
import type { Emit } from './types';

/** Every published product, cached with the rest of the catalog. */
const readCatalog = unstable_cache(
  async () => {
    const rows = await prisma.product.findMany({
      where: { isPublished: true },
      include: PUBLIC_PRODUCT_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    return toPublicProducts(rows);
  },
  ['assistant-catalog-v1'],
  { tags: [CATALOG_TAG], revalidate: CATALOG_TTL }
);

export async function getCatalog(): Promise<CatalogProduct[]> {
  return (await readCatalog()).map(normalizeProduct);
}

const readCategories = unstable_cache(
  async () => prisma.category.findMany({ select: { name: true, slug: true }, orderBy: { name: 'asc' } }),
  ['assistant-categories-v1'],
  { tags: [CATALOG_TAG], revalidate: CATALOG_TTL }
);

export async function getCategories(): Promise<{ name: string; slug: string }[]> {
  try {
    return await readCategories();
  } catch {
    return [];
  }
}

/** Per-request state shared by the tools. */
export interface ToolContext {
  req: Request;
  settings: StoreSettings;
  emit: Emit;
  /** Products the agent has seen this request, by slug, for turning [[product:slug]] into cards. */
  seen: Map<string, CatalogProduct>;
  couponChecks: number;
}

export async function searchProductsTool(ctx: ToolContext, query: ProductQuery) {
  const [catalog, categories] = await Promise.all([getCatalog(), getCategories()]);
  const result = searchCatalog(catalog, query, categories);
  for (const p of result.products) ctx.seen.set(p.slug, p);
  return {
    total: result.total,
    relaxedFilters: result.relaxed.length ? result.relaxed : undefined,
    note: result.relaxed.length
      ? `Nothing matched every filter, so these filters were dropped: ${result.relaxed.join(', ')}. Say so to the customer.`
      : undefined,
    products: result.products.map(productFacts),
  };
}

export async function productDetailsTool(ctx: ToolContext, slug: string) {
  const raw = await getPublishedProductBySlug(slug.trim().toLowerCase());
  if (!raw) return { error: `No published product with slug "${slug}". Search the catalog instead.` };
  const p = normalizeProduct(raw);
  ctx.seen.set(p.slug, p);
  const r = raw as unknown as Record<string, unknown>;
  return {
    ...productFacts(p),
    description: p.description.slice(0, 900),
    pallu: p.palluDetails || undefined,
    weave: (r.weaveType as string) || undefined,
    care: (r.careInstructions as string) || undefined,
    deliveryEstimate: (r.deliveryEstimate as string) || undefined,
    rating: typeof r.rating === 'number' && r.rating > 0 ? r.rating : undefined,
    reviewCount: typeof r.reviewCount === 'number' && r.reviewCount > 0 ? r.reviewCount : undefined,
    specs: p.specs.length ? p.specs.map((s) => `${s.label}: ${s.value}`) : undefined,
    stockLeft: p.stock,
    variants: p.variants.map((v) => ({ option: v.size || v.color || 'Standard', extraPrice: v.priceDelta || undefined, inStock: v.stock > 0 })),
    url: `/products/${p.slug}`,
  };
}

export function shippingTool(
  settings: StoreSettings,
  subtotal: number,
  method: 'STANDARD' | 'ERODE_SAMEDAY' | 'STORE_PICKUP' = 'STANDARD'
) {
  const fee = calculateShipping(settings, subtotal, method);
  const toFree = Math.max(settings.freeShippingThreshold - subtotal, 0);
  return {
    subtotal: formatINR(subtotal),
    method,
    shippingFee: fee === 0 ? 'Free' : formatINR(fee),
    addForFreeShipping: method !== 'STORE_PICKUP' && toFree > 0 ? formatINR(toFree) : undefined,
    codFee: settings.codEnabled ? formatINR(settings.codFee) : 'COD not available',
  };
}

/** Same rule as /api/coupons/validate, and it shares that endpoint's rate limit. */
export async function couponTool(ctx: ToolContext, code: string, subtotal: number) {
  if (ctx.couponChecks >= 2) return { error: 'Only two coupon checks per message. Ask the customer to apply it at checkout.' };
  ctx.couponChecks++;
  const limited = await rateLimit(ctx.req, 'coupon-validate', { limit: 20, windowSec: 600 });
  if (limited) return { error: 'Too many coupon checks. Ask the customer to try again in a few minutes.' };
  const clean = code.trim().toUpperCase().slice(0, 40);
  const coupon = await prisma.coupon.findUnique({ where: { code: clean } });
  const result = evaluateCoupon(coupon, subtotal);
  if (!result.ok) return { code: clean, valid: false, reason: result.error };
  return { code: clean, valid: true, discount: formatINR(result.discount), payable: formatINR(Math.max(subtotal - result.discount, 0)) };
}

/** Resolves [[product:slug]] markers to cards, checking each one is a real published product. */
export async function resolveProducts(ctx: ToolContext, slugs: string[]): Promise<CatalogProduct[]> {
  const out: CatalogProduct[] = [];
  for (const slug of slugs.slice(0, 8)) {
    let p = ctx.seen.get(slug);
    if (!p) {
      const raw = await getPublishedProductBySlug(slug).catch(() => null);
      if (raw) p = normalizeProduct(raw);
    }
    if (p) out.push({ ...p, description: p.description.slice(0, 160) });
  }
  return out;
}
