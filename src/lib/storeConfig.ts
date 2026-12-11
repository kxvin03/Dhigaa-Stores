/**
 * Server-side load/save for the store configuration (see storeConfigShared.ts).
 * Settings live as one JSON row in StoreSetting (key "store"); the theme lives in ThemeSetting.
 */
import { unstable_cache, unstable_noStore as noStore } from 'next/cache';
import { prisma } from './prisma';
import {
  DEFAULT_SETTINGS,
  DEFAULT_THEME,
  HEADING_FONTS,
  HOME_SECTIONS,
  LEGACY_ROW_SECTION_IDS,
  THEME_COLOR_KEYS,
  type Announcement,
  type HomeSectionState,
  type StoreConfig,
  type StoreSettings,
  type StoreTheme,
} from './storeConfigShared';

const SETTINGS_KEY = 'store';
const THEME_ID = 'default';

export class ConfigInputError extends Error {}

type Body = Record<string, unknown>;

// ---------- validation helpers ----------

function text(value: unknown, label: string, { required = true, max = 300 } = {}): string {
  if (typeof value !== 'string') throw new ConfigInputError(`${label} must be text`);
  const t = value.trim();
  if (required && !t) throw new ConfigInputError(`${label} is required`);
  if (t.length > max) throw new ConfigInputError(`${label} is too long (max ${max} characters)`);
  return t;
}

function money(value: unknown, label: string): number {
  const n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  if (!Number.isFinite(n) || n < 0) throw new ConfigInputError(`${label} must be 0 or more`);
  if (n > 10_000_000) throw new ConfigInputError(`${label} is too large`);
  return Math.round(n);
}

function bool(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') throw new ConfigInputError(`${label} must be on or off`);
  return value;
}

function hexColor(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value.trim())) {
    throw new ConfigInputError(`${label} must be a colour like #B8924A`);
  }
  return value.trim().toUpperCase();
}

function link(value: unknown, label: string): string {
  const l = text(value, label, { required: false, max: 500 });
  if (l && !l.startsWith('/') && !/^https?:\/\//i.test(l)) {
    throw new ConfigInputError(`${label} must start with / (a store page) or https://`);
  }
  return l;
}

function announcements(value: unknown): Announcement[] {
  if (!Array.isArray(value)) throw new ConfigInputError('Announcements must be a list');
  if (value.length > 12) throw new ConfigInputError('Use at most 12 announcements');
  return value.map((a, i) => ({
    text: text((a as Body)?.text, `Announcement ${i + 1}`, { max: 160 }),
    link: link((a as Body)?.link ?? '', `Announcement ${i + 1} link`),
  }));
}

const COLLECTION_SECTION = /^collection:[a-z0-9][a-z0-9-]{0,59}$/;
const LEGACY_ROWS = new Set<string>(LEGACY_ROW_SECTION_IDS);

/**
 * Accepts any subset/order of known section ids plus product rows ("collection:<key>");
 * legacy row ids are read as rows, unknown ids dropped, missing fixed sections appended.
 */
function homeSections(value: unknown, strict: boolean): HomeSectionState[] {
  if (!Array.isArray(value)) {
    if (strict) throw new ConfigInputError('Homepage sections must be a list');
    return DEFAULT_SETTINGS.homeSections;
  }
  // A layout saved before the retail sections existed holds none of their ids.
  // Reading it back as-is would keep the old showroom on top, so use the new defaults.
  if (!strict) {
    const retailIds = new Set<string>(HOME_SECTIONS.filter((s) => s.retail).map((s) => s.id));
    if (!value.some((item) => retailIds.has(String((item as Body)?.id ?? '')))) {
      return DEFAULT_SETTINGS.homeSections;
    }
  }
  const known = new Set<string>(HOME_SECTIONS.map((s) => s.id));
  const seen = new Set<string>();
  const result: HomeSectionState[] = [];
  for (let i = 0; i < value.length; i++) {
    const item = value[i] as Body;
    const rawId = String(item?.id ?? '');
    const id = LEGACY_ROWS.has(rawId) ? `collection:${rawId}` : rawId;
    if ((!known.has(id) && !COLLECTION_SECTION.test(id)) || seen.has(id)) {
      if (strict) throw new ConfigInputError(`Unknown homepage section "${id}"`);
      continue;
    }
    seen.add(id);
    result.push({ id: id as HomeSectionState['id'], visible: item?.visible !== false });
  }
  for (const s of HOME_SECTIONS) {
    if (!seen.has(s.id)) result.push({ id: s.id, visible: s.defaultVisible });
  }
  return result;
}

/** Validates a partial settings update and merges it over the current settings. */
function mergeSettings(current: StoreSettings, body: Body): StoreSettings {
  const next = { ...current };
  const has = (k: keyof StoreSettings) => k in body;

  if (has('storeName')) next.storeName = text(body.storeName, 'Store name', { max: 80 });
  if (has('phone')) {
    next.phone = text(body.phone, 'Phone', { max: 30 });
    if (next.phone.replace(/\D/g, '').length < 10) throw new ConfigInputError('Phone must have at least 10 digits');
  }
  if (has('whatsapp')) {
    next.whatsapp = text(body.whatsapp, 'WhatsApp number', { max: 30 }).replace(/\D/g, '');
    if (next.whatsapp.length < 10 || next.whatsapp.length > 15) {
      throw new ConfigInputError('WhatsApp number must be 10–15 digits including country code, e.g. 919092806555');
    }
  }
  if (has('email')) {
    next.email = text(body.email, 'Email', { max: 120 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email)) throw new ConfigInputError('Email address looks invalid');
  }
  if (has('address')) next.address = text(body.address, 'Address', { max: 300 });
  if (has('gstin')) {
    next.gstin = text(body.gstin, 'GSTIN', { required: false, max: 15 }).toUpperCase();
    if (next.gstin && !/^[0-9A-Z]{15}$/.test(next.gstin)) throw new ConfigInputError('GSTIN must be 15 letters/digits');
  }
  if (has('freeShippingThreshold')) next.freeShippingThreshold = money(body.freeShippingThreshold, 'Free shipping threshold');
  if (has('shippingFee')) next.shippingFee = money(body.shippingFee, 'Shipping fee');
  if (has('codEnabled')) next.codEnabled = bool(body.codEnabled, 'Cash on delivery');
  if (has('codFee')) next.codFee = money(body.codFee, 'COD fee');
  if (has('erodeSameDayEnabled')) next.erodeSameDayEnabled = bool(body.erodeSameDayEnabled, 'Erode same-day delivery');
  if (has('storePickupEnabled')) next.storePickupEnabled = bool(body.storePickupEnabled, 'Store pickup');
  if (has('assistantEnabled')) next.assistantEnabled = bool(body.assistantEnabled, 'Dhigaa AI assistant');
  if (has('assistantGreeting')) next.assistantGreeting = text(body.assistantGreeting, 'Assistant greeting', { required: false, max: 140 });
  if (has('announcements')) next.announcements = announcements(body.announcements);
  if (has('homeSections')) next.homeSections = homeSections(body.homeSections, true);

  return next;
}

function mergeTheme(current: StoreTheme, body: Body): StoreTheme {
  const next = { ...current };
  for (const key of THEME_COLOR_KEYS) {
    if (key in body) next[key] = hexColor(body[key], `${key} colour`);
  }
  if ('fontHeading' in body) {
    if (!HEADING_FONTS.includes(body.fontHeading as StoreTheme['fontHeading'])) {
      throw new ConfigInputError(`Heading font must be one of: ${HEADING_FONTS.join(', ')}`);
    }
    next.fontHeading = body.fontHeading as StoreTheme['fontHeading'];
  }
  if ('cardRadius' in body) {
    const r = String(body.cardRadius ?? '').trim();
    const n = parseFloat(r);
    if (!/^\d+(\.\d+)?rem$/.test(r) || n > 3) throw new ConfigInputError('Corner roundness must be between 0rem and 3rem');
    next.cardRadius = r;
  }
  if ('enable3D' in body) next.enable3D = bool(body.enable3D, '3D viewer');
  return next;
}

// ---------- reads ----------

/** Stored settings merged over defaults. Tolerates missing/old/corrupt rows. */
async function readSettings(): Promise<StoreSettings> {
  const row = await prisma.storeSetting.findUnique({ where: { key: SETTINGS_KEY } });
  if (!row) return DEFAULT_SETTINGS;
  let stored: Body = {};
  try {
    stored = JSON.parse(row.value);
  } catch {
    console.error('StoreSetting "store" is not valid JSON; using defaults');
    return DEFAULT_SETTINGS;
  }
  // Merge field by field so one bad value can't take the storefront down.
  let settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof StoreSettings)[]) {
    if (!(key in stored)) continue;
    try {
      settings = key === 'homeSections'
        ? { ...settings, homeSections: homeSections(stored.homeSections, false) }
        : mergeSettings(settings, { [key]: stored[key] });
    } catch {
      /* keep default for this field */
    }
  }
  return settings;
}

async function readTheme(): Promise<StoreTheme> {
  const row = await prisma.themeSetting.findUnique({ where: { id: THEME_ID } });
  if (!row) return DEFAULT_THEME;
  const candidate: Body = {
    primary: row.primaryColor,
    secondary: row.secondaryColor,
    cream: row.creamColor,
    espresso: row.espressoColor,
    blush: row.blushColor,
    fontHeading: row.fontHeading,
    cardRadius: row.borderRadius,
    enable3D: row.enable3DHero,
  };
  let theme = { ...DEFAULT_THEME };
  for (const key of Object.keys(candidate)) {
    try {
      theme = mergeTheme(theme, { [key]: candidate[key] });
    } catch {
      /* keep default for this field */
    }
  }
  return theme;
}

/** Cache tag for the store config; admin saves call revalidateTag(STORE_CONFIG_TAG). */
export const STORE_CONFIG_TAG = 'store-config';

export async function readStoreConfigFresh(): Promise<StoreConfig> {
  const [settings, theme] = await Promise.all([readSettings(), readTheme()]);
  return { settings, theme };
}

// Every page renders the root layout, so without this cache each page view would
// cost two DB queries. Cached in Next's data cache (shared across serverless
// instances on Vercel), invalidated on admin save, and refreshed at least every
// 5 minutes in case the DB is edited directly.
const readStoreConfigCached = unstable_cache(readStoreConfigFresh, ['store-config-v1'], {
  tags: [STORE_CONFIG_TAG],
  revalidate: 300,
});

/** Current config for rendering. Pages stay dynamic; the DB reads are cached. */
export async function getStoreConfig(): Promise<StoreConfig> {
  noStore();
  try {
    return await readStoreConfigCached();
  } catch (error) {
    console.error('Could not load store config; using defaults', error);
    return { settings: DEFAULT_SETTINGS, theme: DEFAULT_THEME };
  }
}

// ---------- writes ----------

export async function updateStoreConfig(body: Body): Promise<StoreConfig> {
  // Read straight from the DB so an edit never merges onto a cached copy.
  const current = await readStoreConfigFresh();
  const settingsBody = (body.settings ?? {}) as Body;
  const themeBody = (body.theme ?? {}) as Body;
  if (typeof settingsBody !== 'object' || typeof themeBody !== 'object') {
    throw new ConfigInputError('Invalid request');
  }

  const settings = mergeSettings(current.settings, settingsBody);
  const theme = mergeTheme(current.theme, themeBody);

  if (Object.keys(settingsBody).length > 0) {
    await prisma.storeSetting.upsert({
      where: { key: SETTINGS_KEY },
      create: { key: SETTINGS_KEY, value: JSON.stringify(settings), description: 'Admin store settings (JSON)' },
      update: { value: JSON.stringify(settings) },
    });
  }

  if (Object.keys(themeBody).length > 0) {
    const data = {
      primaryColor: theme.primary,
      secondaryColor: theme.secondary,
      creamColor: theme.cream,
      espressoColor: theme.espresso,
      blushColor: theme.blush,
      fontHeading: theme.fontHeading,
      borderRadius: theme.cardRadius,
      enable3DHero: theme.enable3D,
    };
    await prisma.themeSetting.upsert({ where: { id: THEME_ID }, create: { id: THEME_ID, ...data }, update: data });
  }

  return { settings, theme };
}
