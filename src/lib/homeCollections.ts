/**
 * Homepage product rows ("Homepage Rows" in the admin). Browser-safe.
 *
 * A row shows its hand-picked products first (in their saved order), then fills
 * up to `maxItems` with products matching its rule. Where the row sits on the
 * homepage, and whether it is shown, is part of the CMS layout, as the section
 * id "collection:<key>".
 */
import type { CatalogProduct } from './catalog';

export const COLLECTION_RULES = ['MANUAL', 'NEWEST', 'BESTSELLER', 'FEATURED', 'FESTIVAL', 'CATEGORY', 'ATTRIBUTE'] as const;
export type CollectionRule = (typeof COLLECTION_RULES)[number];

export const RULE_LABELS: Record<CollectionRule, string> = {
  MANUAL: 'Hand-picked products only',
  NEWEST: 'Newest products',
  BESTSELLER: 'Products marked Best seller',
  FEATURED: 'Products marked Featured',
  FESTIVAL: 'Products marked Festival special',
  CATEGORY: 'Products in a category',
  ATTRIBUTE: 'Products with a parameter value',
};

export interface HomeCollectionData {
  id: string;
  key: string;
  title: string;
  subtitle: string | null;
  rule: CollectionRule;
  /** Category slug (CATEGORY) or "paramKey=value" (ATTRIBUTE). */
  ruleValue: string | null;
  maxItems: number;
  viewAllHref: string | null;
  /** Hand-picked product ids, in order. */
  productIds: string[];
}

export const COLLECTION_PREFIX = 'collection:';
export const collectionSectionId = (key: string) => `${COLLECTION_PREFIX}${key}` as const;
export const collectionKeyFromSection = (id: string) =>
  id.startsWith(COLLECTION_PREFIX) ? id.slice(COLLECTION_PREFIX.length) : null;

/** The five product rows the storefront had before rows became editable. */
export const DEFAULT_COLLECTIONS: Omit<HomeCollectionData, 'id' | 'productIds'>[] = [
  { key: 'new-arrivals', title: 'New Arrivals', subtitle: null, rule: 'NEWEST', ruleValue: null, maxItems: 8, viewAllHref: '/shop?sort=newest' },
  { key: 'best-sellers', title: 'Best Sellers', subtitle: null, rule: 'BESTSELLER', ruleValue: null, maxItems: 8, viewAllHref: '/shop?sort=bestseller' },
  { key: 'row-sarees', title: 'Silk & Cotton Sarees', subtitle: null, rule: 'CATEGORY', ruleValue: 'sarees', maxItems: 8, viewAllHref: '/collections/sarees' },
  { key: 'row-bridal', title: 'The Bridal Collection', subtitle: null, rule: 'CATEGORY', ruleValue: 'bridal-wear', maxItems: 8, viewAllHref: '/collections/bridal-wear' },
  { key: 'row-salwar', title: 'Salwar Suits & Anarkalis', subtitle: null, rule: 'CATEGORY', ruleValue: 'salwar-suits', maxItems: 8, viewAllHref: '/collections/salwar-suits' },
];

export function splitAttributeRule(ruleValue: string | null): { key: string; value: string } | null {
  if (!ruleValue) return null;
  const i = ruleValue.indexOf('=');
  if (i <= 0) return null;
  return { key: ruleValue.slice(0, i), value: ruleValue.slice(i + 1) };
}

/** Does a product match the row's automatic rule? (MANUAL matches nothing.) */
export function matchesRule(
  p: Pick<CatalogProduct, 'isBestSeller' | 'isFeatured' | 'isFestivalSpecial' | 'category' | 'specs'>,
  c: Pick<HomeCollectionData, 'rule' | 'ruleValue'>
): boolean {
  switch (c.rule) {
    case 'NEWEST':
      return true;
    case 'BESTSELLER':
      return p.isBestSeller;
    case 'FEATURED':
      return p.isFeatured;
    case 'FESTIVAL':
      return p.isFestivalSpecial;
    case 'CATEGORY':
      return !!c.ruleValue && p.category.slug === c.ruleValue;
    case 'ATTRIBUTE': {
      const attr = splitAttributeRule(c.ruleValue);
      return !!attr && p.specs.some((s) => s.key === attr.key && s.filterValues.includes(attr.value));
    }
    default:
      return false;
  }
}

/**
 * Products for a row: hand-picked first, then rule matches, no duplicates.
 * Not cut to maxItems, so "View all (N)" can show the full count; the row shows the first maxItems.
 */
export function selectCollectionProducts(products: CatalogProduct[], c: HomeCollectionData): CatalogProduct[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const picked = c.productIds.map((id) => byId.get(id)).filter((p): p is CatalogProduct => !!p);
  const pickedIds = new Set(picked.map((p) => p.id));
  let auto = products.filter((p) => !pickedIds.has(p.id) && matchesRule(p, c));
  if (c.rule === 'NEWEST') auto = auto.sort((a, b) => b.createdAt - a.createdAt);
  return [...picked, ...auto];
}

/** Short description of a row's rule for admin lists. */
export function ruleSummary(c: Pick<HomeCollectionData, 'rule' | 'ruleValue'>, categoryName?: (slug: string) => string | undefined) {
  if (c.rule === 'CATEGORY') return `Category: ${(c.ruleValue && categoryName?.(c.ruleValue)) || c.ruleValue || '—'}`;
  if (c.rule === 'ATTRIBUTE') {
    const attr = splitAttributeRule(c.ruleValue);
    return attr ? `Parameter: ${attr.key} = ${attr.value}` : 'Parameter: —';
  }
  return RULE_LABELS[c.rule];
}

/**
 * Reconciles a homepage layout with the rows that exist: drops sections of
 * deleted rows and appends rows missing from the layout as hidden (so a layout
 * saved in another tab can never lose a row).
 */
export function withAllCollections<T extends { id: string; visible: boolean }>(sections: T[], keys: string[]): T[] {
  const existing = new Set(keys);
  const seen = new Set<string>();
  const result = sections.filter((s) => {
    const key = collectionKeyFromSection(s.id);
    if (key === null) return true;
    if (!existing.has(key)) return false;
    seen.add(key);
    return true;
  });
  for (const key of keys) {
    if (!seen.has(key)) result.push({ id: collectionSectionId(key), visible: false } as T);
  }
  return result;
}
