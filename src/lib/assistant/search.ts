/**
 * Catalog search for the assistant. Pure (no database access), so both engines
 * and the scenario script share it. Fabric, occasion and colour reuse the shop
 * filter families from facets.ts, so "kanjivaram", "red" or "wedding" mean the
 * same thing here as in the /shop filters.
 */
import type { CatalogProduct } from '@/lib/catalog';
import {
  COLOR_FAMILIES,
  FABRIC_FAMILIES,
  OCCASION_FAMILIES,
  sortProducts,
  type Family,
} from '@/lib/facets';

export type SearchSort = 'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'bestseller';

export interface ProductQuery {
  query?: string;
  category?: string;
  fabric?: string;
  occasion?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  onSale?: boolean;
  inStockOnly?: boolean;
  sort?: SearchSort;
  limit?: number;
}

export interface SearchResult {
  products: CatalogProduct[];
  total: number;
  /** Filters that were dropped because nothing matched them all. */
  relaxed: string[];
}

/** Shopper words mapped to the words used in the catalog. */
const SYNONYMS: Record<string, string[]> = {
  kanjivaram: ['kanchipuram'],
  kanjeevaram: ['kanchipuram'],
  kanchi: ['kanchipuram'],
  pattu: ['silk'],
  marriage: ['wedding', 'bridal'],
  muhurtham: ['bridal', 'wedding'],
  bride: ['bridal'],
  engagement: ['wedding', 'reception'],
  office: ['work', 'daily'],
  daily: ['casual', 'daily'],
  festival: ['festive'],
  diwali: ['festive'],
  pongal: ['festive'],
  navratri: ['festive'],
  pooja: ['festive', 'puja'],
  maroon: ['red', 'maroon'],
  golden: ['gold'],
  kids: ['kids', 'pavadai'],
  girl: ['kids', 'pavadai'],
  baby: ['kids'],
  lehenga: ['bridal', 'lehenga'],
  churidar: ['salwar'],
  suit: ['salwar'],
  necklace: ['jewellery'],
  jewelry: ['jewellery'],
  earrings: ['jewellery'],
};

const STOPWORDS = new Set(
  'a an and any are can do for from have i in is it me my need of on or please show some something the to under above below with want looking look like would get find best good nice new buy one rs inr price budget around within less than more suggest recommend recommendation piece pieces something anything which what should show tell about help choose option options some pick idea ideas seller sellers bestseller bestsellers arrival arrivals latest newest popular trending collection'.split(
    ' '
  )
);

const CATEGORY_HINTS: { slug: string; match: RegExp }[] = [
  { slug: 'kids-pattu-pavadai', match: /kid|child|girl|pavadai|baby/i },
  { slug: 'bridal-wear', match: /bridal wear|lehenga|bridal-wear/i },
  { slug: 'salwar-suits', match: /salwar|churidar|suit/i },
  { slug: 'kurtis', match: /kurti|kurta/i },
  { slug: 'jewellery-accessories', match: /jewel|necklace|earring|bangle|accessor/i },
  { slug: 'sarees', match: /saree|sari\b/i },
];

function tokens(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 3 || STOPWORDS.has(raw) || /^\d+$/.test(raw)) continue;
    const word = raw.endsWith('s') && raw.length > 4 && !raw.endsWith('ss') ? raw.slice(0, -1) : raw;
    out.push(word, ...(SYNONYMS[raw] ?? SYNONYMS[word] ?? []));
  }
  return Array.from(new Set(out));
}

/** Families named by free text: "kanchipuram silk", "Red", "wedding", or a family id. */
export function familiesFor(text: string | undefined, families: Family[]): Family[] {
  const t = (text || '').trim().toLowerCase();
  if (!t) return [];
  const expanded = [t, ...tokens(t)].join(' ');
  return families.filter(
    (f) => f.id === t || f.match.test(expanded) || f.label.toLowerCase().includes(t)
  );
}

function matchesFamily(value: string | null, text: string | undefined, families: Family[]): boolean {
  if (!text?.trim()) return true;
  const fams = familiesFor(text, families);
  if (fams.length) return !!value && fams.some((f) => f.match.test(value));
  return !!value && value.toLowerCase().includes(text.trim().toLowerCase());
}

export function categorySlugFor(text: string | undefined, known: { slug: string; name: string }[]): string | null {
  const t = (text || '').trim().toLowerCase();
  if (!t) return null;
  const direct = known.find((c) => c.slug === t || c.name.toLowerCase() === t);
  if (direct) return direct.slug;
  const partial = known.find((c) => t.includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(t));
  if (partial) return partial.slug;
  return CATEGORY_HINTS.find((h) => h.match.test(t))?.slug ?? null;
}

function score(p: CatalogProduct, words: string[]): number {
  if (!words.length) return 0;
  const name = p.name.toLowerCase();
  const strong = [p.fabric, p.color, p.occasion, p.category.name, p.category.slug, p.zariType, p.borderType]
    .join(' ')
    .toLowerCase();
  const weak = [p.description, p.palluDetails, ...p.specs.map((s) => `${s.label} ${s.value}`)].join(' ').toLowerCase();
  let total = 0;
  for (const w of words) {
    if (name.includes(w)) total += 3;
    else if (strong.includes(w)) total += 2;
    else if (weak.includes(w)) total += 1;
  }
  return total;
}

function run(products: CatalogProduct[], q: ProductQuery, categories: { slug: string; name: string }[]) {
  const cat = categorySlugFor(q.category, categories);
  const words = tokens(q.query || '');
  const scored: { p: CatalogProduct; s: number }[] = [];
  for (const p of products) {
    if (cat && p.category.slug !== cat) continue;
    if (!matchesFamily(p.fabric, q.fabric, FABRIC_FAMILIES)) continue;
    if (!matchesFamily(p.occasion, q.occasion, OCCASION_FAMILIES)) continue;
    if (!matchesFamily(p.color, q.color, COLOR_FAMILIES)) continue;
    if (q.minPrice != null && p.price < q.minPrice) continue;
    if (q.maxPrice != null && p.price > q.maxPrice) continue;
    if (q.onSale && !(p.discountPercent && p.discountPercent > 0)) continue;
    if (q.inStockOnly && p.stock <= 0) continue;
    const s = score(p, words);
    if (words.length && s === 0) continue;
    scored.push({ p, s });
  }
  const sort = q.sort ?? 'relevance';
  let ordered: CatalogProduct[];
  if (sort === 'relevance') {
    ordered = scored
      .sort(
        (a, b) =>
          b.s - a.s ||
          Number(b.p.stock > 0) - Number(a.p.stock > 0) ||
          Number(b.p.isFeatured) - Number(a.p.isFeatured) ||
          Number(b.p.isBestSeller) - Number(a.p.isBestSeller)
      )
      .map((x) => x.p);
  } else {
    ordered = sortProducts(
      scored.map((x) => x.p),
      sort
    );
  }
  return ordered;
}

/**
 * Finds products. If nothing matches every filter, drops the least important
 * filters one at a time (free text, colour, occasion, fabric, price) and says which.
 */
export function searchCatalog(
  products: CatalogProduct[],
  query: ProductQuery,
  categories: { slug: string; name: string }[] = []
): SearchResult {
  const limit = Math.min(Math.max(query.limit ?? 6, 1), 8);
  const knownCats =
    categories.length > 0
      ? categories
      : Array.from(new Map(products.map((p) => [p.category.slug, p.category])).values());

  let q = { ...query };
  const relaxed: string[] = [];
  let found = run(products, q, knownCats);
  const drops: [keyof ProductQuery, string][] = [
    ['query', 'keywords'],
    ['color', 'colour'],
    ['occasion', 'occasion'],
    ['fabric', 'fabric'],
    ['minPrice', 'minimum price'],
    ['maxPrice', 'maximum price'],
  ];
  for (const [key, label] of drops) {
    if (found.length) break;
    if (q[key] == null || q[key] === '') continue;
    q = { ...q, [key]: undefined };
    relaxed.push(label);
    found = run(products, q, knownCats);
  }
  return { products: found.slice(0, limit), total: found.length, relaxed };
}

/** Compact product facts for the model (no images, no internal ids). */
export function productFacts(p: CatalogProduct) {
  return {
    slug: p.slug,
    name: p.name,
    price: p.price,
    mrp: p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice : undefined,
    discountPercent: p.discountPercent ?? undefined,
    category: p.category.name,
    fabric: p.fabric || undefined,
    color: p.color || undefined,
    occasion: p.occasion || undefined,
    zari: p.zariType || undefined,
    border: p.borderType || undefined,
    inStock: p.stock > 0,
    onlyFewLeft: p.stock > 0 && p.stock <= 3 ? p.stock : undefined,
    options: p.variants.length ? p.variants.map((v) => v.size || v.color).filter(Boolean) : undefined,
    bestSeller: p.isBestSeller || undefined,
  };
}

/** Pulls price limits out of text like "under 3000", "below ₹15k", "5000 to 10000", "around 8k". */
export function parsePrice(text: string): { minPrice?: number; maxPrice?: number } {
  const t = text.toLowerCase().replace(/,/g, '');
  const num = (s: string) => {
    const m = s.match(/(\d+(?:\.\d+)?)\s*(k|lakhs?|lacs?|l)?\b/);
    if (!m) return undefined;
    const n = parseFloat(m[1]);
    const unit = m[2];
    return Math.round(unit === 'k' ? n * 1000 : unit ? n * 100000 : n);
  };
  const range = t.match(/(\d+(?:\.\d+)?\s*(?:k|lakhs?|lacs?|l)?\b)\s*(?:-|to|and)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?\s*(?:k|lakhs?|lacs?|l)?\b)/);
  if (range) {
    const a = num(range[1]);
    const b = num(range[2]);
    if (a != null && b != null && b > a && b >= 500) return { minPrice: a, maxPrice: b };
  }
  const under = t.match(/(?:under|below|less than|within|max(?:imum)?|upto|up to|<)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?\s*(?:k|lakhs?|lacs?|l)?\b)/);
  if (under) return { maxPrice: num(under[1]) };
  const over = t.match(/(?:above|over|more than|min(?:imum)?|>)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?\s*(?:k|lakhs?|lacs?|l)?\b)/);
  if (over) return { minPrice: num(over[1]) };
  const around = t.match(/(?:around|about|approx\.?|budget(?: of| is)?)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?\s*(?:k|lakhs?|lacs?|l)?\b)/);
  if (around) {
    const n = num(around[1]);
    if (n) return { minPrice: Math.round(n * 0.7), maxPrice: Math.round(n * 1.25) };
  }
  return {};
}
