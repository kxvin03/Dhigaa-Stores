/** Server side of homepage product rows (see homeCollections.ts). */
import { cache } from 'react';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import type { HomeCollection, HomeCollectionItem } from '@prisma/client';
import { prisma } from './prisma';
import { CATALOG_TAG, CATALOG_TTL } from './cacheTags';
import { InputError } from './formInput';
import { readStoreConfigFresh, STORE_CONFIG_TAG, updateStoreConfig } from './storeConfig';
import {
  COLLECTION_RULES,
  DEFAULT_COLLECTIONS,
  collectionSectionId,
  splitAttributeRule,
  type CollectionRule,
  type HomeCollectionData,
} from './homeCollections';

type Body = Record<string, unknown>;

export function toCollectionData(row: HomeCollection & { items: HomeCollectionItem[] }): HomeCollectionData {
  return {
    id: row.id,
    key: row.key,
    title: row.title,
    subtitle: row.subtitle,
    rule: (COLLECTION_RULES as readonly string[]).includes(row.rule) ? (row.rule as CollectionRule) : 'MANUAL',
    ruleValue: row.ruleValue,
    maxItems: row.maxItems,
    viewAllHref: row.viewAllHref,
    productIds: [...row.items].sort((a, b) => a.position - b.position).map((i) => i.productId),
  };
}

const readHomeCollections = unstable_cache(
  async (): Promise<HomeCollectionData[]> => {
    const rows = await prisma.homeCollection.findMany({ include: { items: true }, orderBy: { createdAt: 'asc' } });
    // Before the admin upgrade script has run there are no rows yet: keep the
    // storefront's original rows rather than an empty homepage.
    if (rows.length === 0) {
      return DEFAULT_COLLECTIONS.map((c) => ({ ...c, id: `default-${c.key}`, productIds: [] }));
    }
    return rows.map(toCollectionData);
  },
  ['home-collections-v1'],
  { tags: [CATALOG_TAG], revalidate: CATALOG_TTL }
);

/** Every homepage row with its hand-picked product ids, for rendering. Cached. */
export const getHomeCollections = cache(() => readHomeCollections());

// ---------------------------------------------------------------------------
// Admin input
// ---------------------------------------------------------------------------

function cleanText(value: unknown, label: string, max: number): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new InputError(`${label} must be text`);
  const text = value.trim();
  if (text.length > max) throw new InputError(`${label} is too long (max ${max} characters)`);
  return text || null;
}

export function collectionKeyFromTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 50);
}

/** Validates a row from the admin; only sent keys are returned (all required ones on create). */
export async function parseCollectionInput(body: Body, existing: HomeCollection | null) {
  const has = (k: string) => k in body;
  const data: Record<string, unknown> = {};

  if (!existing || has('title')) {
    const title = cleanText(body.title, 'Row title', 80);
    if (!title) throw new InputError('Row title is required');
    data.title = title;
  }
  if (!existing) {
    let key = collectionKeyFromTitle(data.title as string) || 'row';
    for (let i = 2; await prisma.homeCollection.findUnique({ where: { key } }); i++) {
      key = `${collectionKeyFromTitle(data.title as string) || 'row'}-${i}`;
    }
    data.key = key;
  }
  if (has('subtitle')) data.subtitle = cleanText(body.subtitle, 'Subtitle', 160);

  const rule = (has('rule') ? body.rule : existing?.rule ?? 'MANUAL') as CollectionRule;
  if (!COLLECTION_RULES.includes(rule)) throw new InputError('Unknown row rule');
  if (has('rule')) data.rule = rule;
  if (has('rule') || has('ruleValue')) {
    const ruleValue = cleanText(has('ruleValue') ? body.ruleValue : existing?.ruleValue, 'Rule value', 120);
    if (rule === 'CATEGORY') {
      if (!ruleValue || !(await prisma.category.findUnique({ where: { slug: ruleValue } }))) {
        throw new InputError('Pick the category this row shows');
      }
    } else if (rule === 'ATTRIBUTE') {
      const attr = splitAttributeRule(ruleValue);
      if (!attr || !attr.value || !(await prisma.productAttribute.findUnique({ where: { key: attr.key } }))) {
        throw new InputError('Pick the parameter and the value this row shows');
      }
    }
    data.ruleValue = rule === 'CATEGORY' || rule === 'ATTRIBUTE' ? ruleValue : null;
  }

  if (!existing || has('maxItems')) {
    const n = Number(body.maxItems ?? 8);
    if (!Number.isInteger(n) || n < 1 || n > 24) throw new InputError('Products shown must be between 1 and 24');
    data.maxItems = n;
  }
  if (has('viewAllHref')) {
    const href = cleanText(body.viewAllHref, '"View all" link', 300);
    if (href && !href.startsWith('/') && !/^https?:\/\//i.test(href)) {
      throw new InputError('"View all" link must be a store path like /shop or a full https:// link');
    }
    data.viewAllHref = href;
  }
  return data;
}

/** Replaces a row's hand-picked products with the given ids, in order. */
export async function replaceCollectionItems(collectionId: string, productIds: unknown) {
  if (!Array.isArray(productIds)) throw new InputError('Products must be a list');
  const ids = Array.from(new Set(productIds.map(String)));
  if (ids.length > 60) throw new InputError('Hand-pick at most 60 products per row');
  const found = await prisma.product.count({ where: { id: { in: ids } } });
  if (found !== ids.length) throw new InputError('One of the chosen products no longer exists');
  await prisma.$transaction([
    prisma.homeCollectionItem.deleteMany({ where: { collectionId } }),
    ...ids.map((productId, i) => prisma.homeCollectionItem.create({ data: { collectionId, productId, position: i + 1 } })),
  ]);
}

// ---------------------------------------------------------------------------
// Homepage layout (CMS) bookkeeping
// ---------------------------------------------------------------------------

async function saveLayout(update: (sections: { id: string; visible: boolean }[]) => { id: string; visible: boolean }[]) {
  const config = await readStoreConfigFresh();
  await updateStoreConfig({ settings: { homeSections: update(config.settings.homeSections) } });
  revalidateTag(STORE_CONFIG_TAG);
  revalidatePath('/', 'layout');
}

/** Shows a new row at the bottom of the product rows (before the trust badges when present). */
export async function addCollectionToLayout(key: string) {
  const id = collectionSectionId(key);
  await saveLayout((sections) => {
    if (sections.some((s) => s.id === id)) return sections;
    const next = [...sections];
    const trust = next.findIndex((s) => s.id === 'trust-strip');
    next.splice(trust >= 0 ? trust : next.length, 0, { id, visible: true });
    return next;
  });
}

export async function removeCollectionFromLayout(key: string) {
  const id = collectionSectionId(key);
  await saveLayout((sections) => sections.filter((s) => s.id !== id));
}

/** Creates the original five rows if none exist yet (idempotent). */
export async function ensureDefaultCollections() {
  if ((await prisma.homeCollection.count()) > 0) return;
  for (const c of DEFAULT_COLLECTIONS) {
    await prisma.homeCollection.create({ data: c });
  }
}

/** Shows or hides a row on the homepage (same switch as Admin → CMS). */
export async function setCollectionVisible(key: string, visible: boolean) {
  const id = collectionSectionId(key);
  await saveLayout((sections) =>
    sections.some((s) => s.id === id)
      ? sections.map((s) => (s.id === id ? { ...s, visible } : s))
      : [...sections, { id, visible }]
  );
}
