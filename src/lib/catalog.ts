/**
 * Catalog normalisation.
 *
 * `/api/products` returns Prisma records (with `category`, `images`, `variants`).
 * Every homepage section reads products through `normalizeProduct` so names,
 * prices, images and options stay identical across sections.
 */

import type { ProductSpec, PublicBadge } from './attributes';

export const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=85';

export interface CatalogVariant {
  id: string;
  size: string | null;
  color: string | null;
  priceDelta: number;
  stock: number;
}

export interface CatalogImage {
  url: string;
  alt: string;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  sku: string;
  name: string;
  /** First word of the product name, e.g. "Aadya" — used for large display titles. */
  shortName: string;
  price: number;
  compareAtPrice: number | null;
  /** Derived only from a real compareAtPrice; null when there is none. */
  discountPercent: number | null;
  image: string;
  images: CatalogImage[];
  category: { name: string; slug: string; image: string | null };
  color: string;
  colorHex: string;
  fabric: string;
  zariType: string | null;
  borderType: string | null;
  palluDetails: string | null;
  occasion: string | null;
  description: string;
  stock: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isFestivalSpecial: boolean;
  /** Epoch milliseconds; 0 when unknown. Used for "Newest" sorting. */
  createdAt: number;
  variants: CatalogVariant[];
  /** Admin-defined parameters with a value, in display order (Admin → Parameters & Badges). */
  specs: ProductSpec[];
  /** Card label chosen in the product editor, or null. */
  badge: PublicBadge | null;
}

export function normalizeProduct(p: any): CatalogProduct {
  const images: CatalogImage[] = (Array.isArray(p.images) ? p.images : [])
    .filter((m: any) => m && m.url && (m.mediaType ? m.mediaType === 'IMAGE' : true))
    .map((m: any) => ({ url: m.url as string, alt: (m.altText as string) || p.name }));

  const image: string = p.imageUrl || images[0]?.url || FALLBACK_PRODUCT_IMAGE;
  if (images.length === 0) images.push({ url: image, alt: p.name });

  const price = Number(p.price) || 0;
  const compare = p.compareAtPrice != null ? Number(p.compareAtPrice) : null;
  const discountPercent =
    compare && compare > price ? Math.round(((compare - price) / compare) * 100) : null;

  const category =
    p.category && typeof p.category === 'object'
      ? { name: p.category.name, slug: p.category.slug, image: p.category.image ?? null }
      : {
          name: String(p.category || 'Collection'),
          slug: slugify(String(p.category || 'collection')),
          image: null,
        };

  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku || '',
    name: p.name,
    shortName: String(p.name || '').split(/\s+/)[0] || p.name,
    price,
    compareAtPrice: compare,
    discountPercent,
    image,
    images,
    category,
    color: p.color || '',
    colorHex: isHex(p.colorHex) ? p.colorHex : '#6A5446',
    fabric: p.fabric || '',
    zariType: p.zariType ?? null,
    borderType: p.borderType ?? null,
    palluDetails: p.palluDetails ?? null,
    occasion: p.occasion ?? null,
    description: p.description || '',
    stock: typeof p.stock === 'number' ? p.stock : 0,
    isFeatured: !!p.isFeatured,
    isBestSeller: !!p.isBestSeller,
    isFestivalSpecial: !!p.isFestivalSpecial,
    createdAt: p.createdAt ? new Date(p.createdAt).getTime() || 0 : 0,
    variants: (Array.isArray(p.variants) ? p.variants : []).map((v: any) => ({
      id: v.id,
      size: v.size ?? null,
      color: v.color ?? null,
      priceDelta: Number(v.priceDelta) || 0,
      stock: typeof v.stock === 'number' ? v.stock : 0,
    })),
    specs: Array.isArray(p.specs) ? p.specs : [],
    badge: p.badge && typeof p.badge === 'object' && p.badge.label ? p.badge : null,
  };
}

/**
 * "Label: value" rows for the product page and quick view: the parameters the
 * admin marked "show on product page", in their order. Falls back to the fixed
 * saree fields when the product carries no parameter data (before the admin
 * upgrade has run).
 */
export function productDetailRows(p: CatalogProduct): [string, string][] {
  if (p.specs.length > 0) {
    return p.specs.filter((s) => s.showOnProductPage).map((s) => [s.label, s.value]);
  }
  return (
    [
      ['Fabric', p.fabric],
      ['Zari', p.zariType],
      ['Border', p.borderType],
      ['Pallu', p.palluDetails],
      ['Occasion', p.occasion],
      ['Colour', p.color],
    ] as [string, string | null][]
  ).filter((row): row is [string, string] => !!row[1]);
}

/** Variant-aware price. */
export function priceFor(p: CatalogProduct, v?: CatalogVariant | null) {
  return p.price + (v?.priceDelta || 0);
}

export function isHex(v: unknown): v is string {
  return typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);
}

/** Relative-luminance check, used to pick readable text over product colours. */
export function isDarkColor(hex: string) {
  let h = hex.replace('#', '');
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L < 0.32;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/** Apparel categories that hang on the rail (jewellery is shown in "Try the Look"). */
export const RAIL_CATEGORY_ORDER = [
  'sarees',
  'bridal-wear',
  'salwar-suits',
  'kurtis',
  'kids-pattu-pavadai',
];

/** Plain-language, short label for a variant chip. */
export function variantLabel(v: CatalogVariant) {
  return v.size || v.color || 'Standard';
}
