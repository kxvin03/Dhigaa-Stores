/**
 * Collection filters and sorting, shared by /shop, /collections/[slug] and the
 * mega-menu links. Fabric, occasion and colour are free text in the catalog
 * ("Pure Kanchipuram Mulberry Silk", "Bridal, Wedding, Reception"), so each filter
 * groups them into families by keyword. A product can belong to several families.
 *
 * State lives in the URL query so links like /shop?fabric=kanchipuram work:
 *   category, fabric, occasion, color, price, sale=1, instock=1, sort, search
 * plus one `p.<key>=value|value` per filterable admin parameter (Admin → Parameters & Badges).
 */
import type { CatalogProduct } from './catalog';

export interface Family {
  id: string;
  label: string;
  match: RegExp;
  /** Swatch colour, for colour families. */
  swatch?: string;
}

export const FABRIC_FAMILIES: Family[] = [
  { id: 'kanchipuram', label: 'Kanchipuram Silk', match: /kanchipuram/i },
  { id: 'soft-silk', label: 'Soft Silk', match: /soft (mulberry )?silk/i },
  { id: 'mulberry', label: 'Mulberry Silk', match: /mulberry/i },
  { id: 'chettinad-cotton', label: 'Chettinad Cotton', match: /chettinad/i },
  { id: 'chanderi', label: 'Chanderi', match: /chanderi/i },
  { id: 'organza', label: 'Organza & Tissue', match: /organza|tissue/i },
  { id: 'pochampally', label: 'Pochampally', match: /pochampally/i },
  { id: 'katan', label: 'Katan & Banarasi', match: /katan|banaras/i },
  { id: 'georgette', label: 'Georgette & Chiffon', match: /georgette|chiffon/i },
  { id: 'raw-silk', label: 'Raw Silk', match: /raw silk/i },
  { id: 'blends', label: 'Silk Blends', match: /blend|art silk|satin|cotton silk|\d+% pure silk/i },
];

export const OCCASION_FAMILIES: Family[] = [
  { id: 'wedding', label: 'Wedding & Bridal', match: /wedding|bridal|muhurtham|reception|engagement|trousseau/i },
  { id: 'festive', label: 'Festive', match: /festive|festival|pongal|diwali|puja|pooja|vratham|temple/i },
  { id: 'party', label: 'Party & Evening', match: /party|cocktail|evening|sangeet|mehendi|haldi/i },
  { id: 'casual', label: 'Daily & Work', match: /daily|casual|work|office|brunch/i },
  { id: 'gifting', label: 'Gifting', match: /gift/i },
  { id: 'dance', label: 'Classical Dance', match: /bharatanatyam|dance/i },
];

export const COLOR_FAMILIES: Family[] = [
  { id: 'red', label: 'Red & Maroon', match: /red|crimson|ruby|maroon|scarlet/i, swatch: '#8B1E2E' },
  { id: 'pink', label: 'Pink & Peach', match: /pink|rose|blush|magenta|peach/i, swatch: '#D9818F' },
  { id: 'yellow', label: 'Yellow & Mustard', match: /yellow|mustard|ochre/i, swatch: '#D7A62B' },
  { id: 'orange', label: 'Orange & Coral', match: /orange|coral/i, swatch: '#E07A4F' },
  { id: 'green', label: 'Green', match: /green|emerald|moss|sage|olive|mint/i, swatch: '#3C7A55' },
  { id: 'blue', label: 'Blue & Teal', match: /blue|navy|sapphire|teal/i, swatch: '#24467A' },
  { id: 'purple', label: 'Purple & Lavender', match: /purple|lavender|violet|wine/i, swatch: '#8B78B8' },
  { id: 'gold', label: 'Gold & Ivory', match: /gold|ivory|cream|copper|bronze/i, swatch: '#C9A45C' },
  { id: 'neutral', label: 'Black & Neutral', match: /black|taupe|brown|grey|gray|white/i, swatch: '#4A403A' },
];

export const PRICE_RANGES = [
  { id: 'under-3000', label: 'Under ₹3,000', min: 0, max: 2999 },
  { id: '3000-10000', label: '₹3,000 – ₹10,000', min: 3000, max: 10000 },
  { id: '10000-20000', label: '₹10,000 – ₹20,000', min: 10001, max: 20000 },
  { id: 'above-20000', label: 'Above ₹20,000', min: 20001, max: Infinity },
] as const;

export const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  { id: 'bestseller', label: 'Best selling' },
  { id: 'newest', label: 'Newest' },
  { id: 'price_asc', label: 'Price, low to high' },
  { id: 'price_desc', label: 'Price, high to low' },
  { id: 'az', label: 'Alphabetically, A–Z' },
] as const;

export type SortId = (typeof SORT_OPTIONS)[number]['id'];

export interface FilterState {
  category: string | null;
  fabric: string[];
  occasion: string[];
  color: string[];
  price: string[];
  sale: boolean;
  inStock: boolean;
  sort: SortId;
  search: string;
  /** Selected values of filterable admin parameters, by parameter key. */
  attrs: Record<string, string[]>;
}

export const EMPTY_FILTERS: FilterState = {
  category: null,
  fabric: [],
  occasion: [],
  color: [],
  price: [],
  sale: false,
  inStock: false,
  sort: 'featured',
  search: '',
  attrs: {},
};

const ATTR_PREFIX = 'p.';
const ATTR_SEP = '|';

const list = (v: string | null) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);

/** Reads filter state from a URL query (URLSearchParams or Next's ReadonlyURLSearchParams). */
export function parseFilters(params: {
  get(name: string): string | null;
  forEach?(cb: (value: string, key: string) => void): void;
}): FilterState {
  const sort = params.get('sort');
  const attrs: Record<string, string[]> = {};
  params.forEach?.((value, key) => {
    if (!key.startsWith(ATTR_PREFIX)) return;
    const values = value.split(ATTR_SEP).map((v) => v.trim()).filter(Boolean);
    if (values.length) attrs[key.slice(ATTR_PREFIX.length)] = values;
  });
  return {
    category: params.get('category')?.toLowerCase() || null,
    fabric: list(params.get('fabric')),
    occasion: list(params.get('occasion')),
    color: list(params.get('color')),
    price: list(params.get('price')),
    sale: params.get('sale') === '1',
    inStock: params.get('instock') === '1',
    sort: SORT_OPTIONS.some((o) => o.id === sort) ? (sort as SortId) : 'featured',
    search: params.get('search')?.slice(0, 80) || '',
    attrs,
  };
}

/** Builds the query string for a filter state (without the leading "?"). */
export function serializeFilters(f: FilterState, { includeCategory = true } = {}): string {
  const q = new URLSearchParams();
  if (includeCategory && f.category) q.set('category', f.category);
  if (f.fabric.length) q.set('fabric', f.fabric.join(','));
  if (f.occasion.length) q.set('occasion', f.occasion.join(','));
  if (f.color.length) q.set('color', f.color.join(','));
  if (f.price.length) q.set('price', f.price.join(','));
  if (f.sale) q.set('sale', '1');
  if (f.inStock) q.set('instock', '1');
  if (f.sort !== 'featured') q.set('sort', f.sort);
  if (f.search.trim()) q.set('search', f.search.trim());
  for (const [key, values] of Object.entries(f.attrs)) {
    if (values.length) q.set(`${ATTR_PREFIX}${key}`, values.join(ATTR_SEP));
  }
  return q.toString();
}

export function isOnSale(p: CatalogProduct) {
  return p.discountPercent != null && p.discountPercent > 0;
}

const matchesAny = (value: string | null, ids: string[], families: Family[]) => {
  if (ids.length === 0) return true;
  if (!value) return false;
  return families.some((fam) => ids.includes(fam.id) && fam.match.test(value));
};

/** Families from `families` that at least one product belongs to (so empty options are hidden). */
export function presentFamilies(
  products: CatalogProduct[],
  families: Family[],
  field: (p: CatalogProduct) => string | null
) {
  return families
    .map((fam) => ({ ...fam, count: products.filter((p) => fam.match.test(field(p) || '')).length }))
    .filter((fam) => fam.count > 0);
}

export function applyFilters(products: CatalogProduct[], f: FilterState): CatalogProduct[] {
  const q = f.search.trim().toLowerCase();
  const ranges = PRICE_RANGES.filter((r) => f.price.includes(r.id));

  const result = products.filter((p) => {
    if (f.category && p.category.slug !== f.category) return false;
    if (!matchesAny(p.fabric, f.fabric, FABRIC_FAMILIES)) return false;
    if (!matchesAny(p.occasion, f.occasion, OCCASION_FAMILIES)) return false;
    if (!matchesAny(p.color, f.color, COLOR_FAMILIES)) return false;
    if (ranges.length && !ranges.some((r) => p.price >= r.min && p.price <= r.max)) return false;
    if (f.sale && !isOnSale(p)) return false;
    if (f.inStock && p.stock <= 0) return false;
    for (const [key, values] of Object.entries(f.attrs)) {
      if (!values.length) continue;
      const spec = p.specs.find((s) => s.key === key);
      if (!spec || !spec.filterValues.some((v) => values.includes(v))) return false;
    }
    if (q) {
      const hay = [p.name, p.description, p.fabric, p.color, p.category.name, p.occasion]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return sortProducts(result, f.sort);
}

export function sortProducts(products: CatalogProduct[], sort: SortId): CatalogProduct[] {
  const out = [...products];
  switch (sort) {
    case 'price_asc':
      return out.sort((a, b) => a.price - b.price);
    case 'price_desc':
      return out.sort((a, b) => b.price - a.price);
    case 'newest':
      return out.sort((a, b) => b.createdAt - a.createdAt);
    case 'az':
      return out.sort((a, b) => a.name.localeCompare(b.name));
    case 'bestseller':
      return out.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
    case 'featured':
    default:
      // Featured first, then best sellers, then the catalog order (newest first).
      return out.sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isBestSeller) - Number(a.isBestSeller)
      );
  }
}

/** Number of active filters (sort and search excluded), for the "Filter (n)" button. */
export function activeFilterCount(f: FilterState) {
  const attrCount = Object.values(f.attrs).reduce((n, v) => n + v.length, 0);
  return f.fabric.length + f.occasion.length + f.color.length + f.price.length + attrCount + (f.sale ? 1 : 0) + (f.inStock ? 1 : 0);
}

export interface AttributeFacet {
  key: string;
  label: string;
  options: { value: string; count: number }[];
}

/** Filter groups for the admin's filterable parameters, built from the products shown. */
export function attributeFacets(products: CatalogProduct[]): AttributeFacet[] {
  const facets = new Map<string, { label: string; counts: Map<string, number> }>();
  for (const p of products) {
    for (const s of p.specs) {
      if (!s.filterable) continue;
      let facet = facets.get(s.key);
      if (!facet) facets.set(s.key, (facet = { label: s.label, counts: new Map() }));
      for (const v of s.filterValues) facet.counts.set(v, (facet.counts.get(v) ?? 0) + 1);
    }
  }
  return Array.from(facets, ([key, f]) => ({
    key,
    label: f.label,
    options: Array.from(f.counts, ([value, count]) => ({ value, count })).sort((a, b) =>
      a.value.localeCompare(b.value, undefined, { numeric: true })
    ),
  }));
}

/** Toggles one parameter value in a filter state. */
export function toggleAttrFilter(f: FilterState, key: string, value: string): FilterState {
  const cur = f.attrs[key] ?? [];
  const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
  const attrs = { ...f.attrs };
  if (next.length) attrs[key] = next;
  else delete attrs[key];
  return { ...f, attrs };
}
