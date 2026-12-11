/**
 * Store configuration edited from the admin panel (Settings, Theme, CMS) and read by
 * the storefront. Browser-safe: no Prisma imports here (see storeConfig.ts for the DB side).
 */

export interface Announcement {
  text: string;
  link: string;
}

/** A product row from Admin → Homepage Rows, placed in the layout as "collection:<key>". */
export type CollectionSectionId = `collection:${string}`;

export interface HomeSectionState {
  id: HomeSectionId | CollectionSectionId;
  visible: boolean;
}

export interface StoreSettings {
  storeName: string;
  phone: string;
  /** Digits only, with country code, e.g. 919092806555 — used for wa.me links. */
  whatsapp: string;
  email: string;
  address: string;
  gstin: string;
  freeShippingThreshold: number;
  shippingFee: number;
  codEnabled: boolean;
  codFee: number;
  erodeSameDayEnabled: boolean;
  storePickupEnabled: boolean;
  /** Dhigaa AI shopping assistant (floating launcher + chat). */
  assistantEnabled: boolean;
  /** Greeting bubble shown next to the assistant launcher once per visit; empty hides it. */
  assistantGreeting: string;
  announcements: Announcement[];
  homeSections: HomeSectionState[];
}

export interface StoreTheme {
  primary: string;
  secondary: string;
  cream: string;
  espresso: string;
  blush: string;
  fontHeading: HeadingFont;
  cardRadius: string;
  enable3D: boolean;
}

export interface StoreConfig {
  settings: StoreSettings;
  theme: StoreTheme;
}

/**
 * Fixed homepage sections. Ids map to components in src/components/home/HomePage.tsx.
 * `retail` sections make up the default storefront; the original showroom sections
 * stay available but start hidden (Admin → CMS). Product rows are not listed here:
 * they are editable data (Admin → Homepage Rows) placed as "collection:<key>".
 */
export const HOME_SECTIONS = [
  { id: 'sale-hero', label: 'Sale banner slider', description: 'Rotating promo banners with a Shop Now button', defaultVisible: true, retail: true },
  { id: 'brand-intro', label: 'Brand introduction', description: 'Short centred paragraph about the store', defaultVisible: true, retail: true },
  { id: 'category-strip', label: 'Shop by category', description: 'Category tiles from the catalog', defaultVisible: true, retail: true },
  { id: 'spotlight-tiles', label: 'Spotlight tiles', description: 'Two large image tiles with Shop this / Shop all', defaultVisible: true, retail: true },
  { id: 'trust-strip', label: 'Trust badges', description: 'Free shipping, COD, secure payment, handloom', defaultVisible: true, retail: true },
  { id: 'testimonials', label: 'Customer love', description: 'Customer quotes (placeholder text in src/data/storefront.ts: add real reviews before turning on)', defaultVisible: false, retail: true },
  { id: 'hero', label: 'Hero showroom', description: 'Opening image banner with the gold ticker', defaultVisible: false, retail: false },
  { id: 'moods', label: 'Shop by mood', description: 'Arched category gallery', defaultVisible: false, retail: false },
  { id: 'try-the-look', label: 'Try the look', description: 'Styled-look carousel with “In this look” products', defaultVisible: false, retail: false },
  { id: 'pick-a-silk', label: 'Pick a silk', description: 'Fabric picker', defaultVisible: false, retail: false },
  { id: 'clothing-rail', label: 'Every piece, side by side', description: 'Scrolling product rail', defaultVisible: false, retail: false },
  { id: 'brand-film', label: 'The Dhigaa film', description: 'Brand film block', defaultVisible: false, retail: false },
  { id: 'reels', label: 'The Dhigaa reels', description: 'Reel carousel', defaultVisible: false, retail: false },
  { id: 'featured', label: 'Featured collection', description: '“Silks for the day that stays with you”', defaultVisible: false, retail: false },
] as const;

export type HomeSectionId = (typeof HOME_SECTIONS)[number]['id'];

/** Section ids that were fixed product rows before rows became editable; read as "collection:<id>". */
export const LEGACY_ROW_SECTION_IDS = ['new-arrivals', 'best-sellers', 'row-sarees', 'row-bridal', 'row-salwar'] as const;

/** Default homepage layout, top to bottom. */
const DEFAULT_HOME_LAYOUT: HomeSectionState[] = [
  ...(['sale-hero', 'brand-intro', 'category-strip'] as const).map((id) => ({ id, visible: true })),
  { id: 'collection:new-arrivals', visible: true },
  { id: 'spotlight-tiles', visible: true },
  { id: 'collection:best-sellers', visible: true },
  { id: 'collection:row-sarees', visible: true },
  { id: 'collection:row-bridal', visible: true },
  { id: 'collection:row-salwar', visible: true },
  ...HOME_SECTIONS.filter((s) => !['sale-hero', 'brand-intro', 'category-strip', 'spotlight-tiles'].includes(s.id)).map(
    (s) => ({ id: s.id, visible: s.defaultVisible })
  ),
];

export const HEADING_FONTS = ['Playfair Display', 'Cormorant Garamond', 'Georgia'] as const;
export type HeadingFont = (typeof HEADING_FONTS)[number];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Dhigaa Fashions',
  phone: '+91 9092806555',
  whatsapp: '919092806555',
  email: 'dhigaafashions@gmail.com',
  address: 'Dhigaa Fashions Atelier, 128 Nethaji Road, Erode, Tamil Nadu 638001',
  gstin: '33AAACD1234F1Z8',
  freeShippingThreshold: 2500,
  shippingFee: 150,
  codEnabled: true,
  codFee: 99,
  erodeSameDayEnabled: true,
  storePickupEnabled: true,
  assistantEnabled: true,
  assistantGreeting: "Hi! I'm Dhigaa AI. Need help finding a saree or tracking an order?",
  announcements: [
    { text: 'Free shipping on all orders above ₹2,500', link: '/shop' },
    { text: 'Use code DHIGAA10 for 10% off orders above ₹5,000', link: '/shop' },
    { text: 'The festive silk edit is live: shop now', link: '/collections/sarees' },
    { text: 'International orders: WhatsApp us on +91 9092806555', link: 'https://wa.me/919092806555' },
  ],
  homeSections: DEFAULT_HOME_LAYOUT,
};

export const DEFAULT_THEME: StoreTheme = {
  primary: '#6A5446',
  secondary: '#B8924A',
  cream: '#F5EEE2',
  espresso: '#2B211C',
  blush: '#E8D5C8',
  fontHeading: 'Playfair Display',
  cardRadius: '0.25rem',
  enable3D: true,
};

export const THEME_COLOR_KEYS = ['primary', 'secondary', 'cream', 'espresso', 'blush'] as const;

/** "#B8924A" -> "184 146 74" (space-separated channels for rgb(var(--x) / alpha)). */
export function hexToChannels(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** CSS custom properties for a theme. Values are pre-validated, so they're safe to inline. */
export function themeCssVars(theme: StoreTheme): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const key of THEME_COLOR_KEYS) vars[`--theme-${key}`] = hexToChannels(theme[key]);
  vars['--font-heading'] = `'${theme.fontHeading}', Georgia, serif`;
  vars['--radius-card'] = theme.cardRadius;
  return vars;
}

export function themeCssText(theme: StoreTheme): string {
  const body = Object.entries(themeCssVars(theme))
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
  // html:root beats the :root defaults in globals.css regardless of stylesheet order.
  return `html:root{${body}}`;
}

/** wa.me link for the store's WhatsApp number, optionally with a prefilled message. */
export function whatsappUrl(settings: Pick<StoreSettings, 'whatsapp'>, text?: string): string {
  const base = `https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** tel: link for the store phone. */
export function telUrl(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** Shipping rule shared by the cart, checkout page and the create-order API. */
export function calculateShipping(
  settings: Pick<StoreSettings, 'freeShippingThreshold' | 'shippingFee'>,
  subtotal: number,
  deliveryMethod: 'STANDARD' | 'ERODE_SAMEDAY' | 'STORE_PICKUP'
): number {
  if (deliveryMethod === 'STORE_PICKUP') return 0;
  return subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
}
