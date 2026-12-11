/**
 * Server-side parsing for the admin product editor.
 *
 * Turns the editor's JSON body into Prisma writes for a product, its photos
 * (Media) and its variants. Only keys present in the body are written, so the
 * same code serves full edits and quick toggles (e.g. `{ isPublished: false }`).
 */
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { parseAttributeValues, toAttributeDef, validateAttributeValues } from './attributesServer';

type Tx = Prisma.TransactionClient;
type Body = Record<string, unknown>;

export class ProductInputError extends Error {}

export const PRODUCT_INCLUDE = {
  category: true,
  images: { orderBy: { displayOrder: 'asc' } },
  variants: { orderBy: { sku: 'asc' } },
  badge: true,
  homeCollectionItems: { select: { collectionId: true, position: true } },
} satisfies Prisma.ProductInclude;

const OPTIONAL_TEXT = [
  'zariType',
  'borderType',
  'palluDetails',
  'weaveType',
  'occasion',
  'colorHex',
  'careInstructions',
  'deliveryEstimate',
] as const;

const BOOLEAN_FIELDS = ['isFeatured', 'isBestSeller', 'isFestivalSpecial', 'isPublished'] as const;

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function optText(value: unknown, label: string): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new ProductInputError(`${label} must be text`);
  }
  const trimmed = String(value).trim();
  return trimmed || null;
}

function reqText(value: unknown, label: string): string {
  const text = optText(value, label);
  if (!text) throw new ProductInputError(`${label} is required`);
  return text;
}

function num(
  value: unknown,
  label: string,
  opts: { integer?: boolean; min?: number; max?: number; optional?: boolean } = {}
): number | null {
  if (value === null || value === undefined || value === '') {
    if (opts.optional) return null;
    throw new ProductInputError(`${label} is required`);
  }
  const n = Number(value);
  if (!Number.isFinite(n)) throw new ProductInputError(`${label} must be a number`);
  if (opts.integer && !Number.isInteger(n)) throw new ProductInputError(`${label} must be a whole number`);
  if (opts.min !== undefined && n < opts.min) throw new ProductInputError(`${label} cannot be less than ${opts.min}`);
  if (opts.max !== undefined && n > opts.max) throw new ProductInputError(`${label} cannot be more than ${opts.max}`);
  return n;
}

function isValidImageUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith('/');
}

async function resolveCategoryId(tx: Tx, rawName: unknown): Promise<string> {
  const name = reqText(rawName, 'Category');
  const slug = slugify(name);
  if (!slug) throw new ProductInputError('Category name must contain letters or numbers');

  const existing = await tx.category.findFirst({ where: { OR: [{ name }, { slug }] } });
  if (existing) return existing.id;

  const created = await tx.category.create({ data: { name, slug } });
  return created.id;
}

async function uniqueSlug(tx: Tx, base: string): Promise<string> {
  let candidate = base;
  for (let i = 2; await tx.product.findUnique({ where: { slug: candidate } }); i++) {
    candidate = `${base}-${i}`;
  }
  return candidate;
}

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

/** Builds the scalar product fields + category for a create or update. */
async function buildProductData(tx: Tx, body: Body, mode: 'create' | 'update') {
  const has = (key: string) => key in body;
  const data: Record<string, unknown> = {};

  if (mode === 'create' || has('name')) data.name = reqText(body.name, 'Product name');

  if (has('slug') && optText(body.slug, 'URL slug')) {
    const slug = slugify(String(body.slug));
    if (!slug) throw new ProductInputError('URL slug must contain letters or numbers');
    data.slug = slug;
  } else if (mode === 'create') {
    const base = slugify(data.name as string);
    if (!base) throw new ProductInputError('Product name must contain letters or numbers');
    data.slug = await uniqueSlug(tx, base);
  }

  if (has('sku') && optText(body.sku, 'SKU')) data.sku = optText(body.sku, 'SKU');
  else if (mode === 'create') data.sku = `DHI-${Date.now().toString(36).toUpperCase()}-${randomSuffix()}`;

  if (mode === 'create' || has('category')) data.categoryId = await resolveCategoryId(tx, body.category);

  if (mode === 'create' || has('price')) {
    const price = num(body.price, 'Selling price', { min: 0 })!;
    if (price <= 0) throw new ProductInputError('Selling price must be more than 0');
    data.price = price;
  }
  if (has('compareAtPrice')) data.compareAtPrice = num(body.compareAtPrice, 'Original price', { min: 0, optional: true });
  if (has('costPrice')) data.costPrice = num(body.costPrice, 'Cost price', { min: 0, optional: true });
  if (
    typeof data.price === 'number' &&
    typeof data.compareAtPrice === 'number' &&
    data.compareAtPrice <= data.price
  ) {
    throw new ProductInputError('Original price must be higher than the selling price (or left empty)');
  }

  if (has('stock')) data.stock = num(body.stock, 'Stock', { integer: true, min: 0 });

  if (mode === 'create' || has('fabric')) data.fabric = optText(body.fabric, 'Fabric') ?? 'Pure Silk';
  if (mode === 'create' || has('color')) data.color = optText(body.color, 'Colour') ?? 'Heritage Gold';
  if (mode === 'create' || has('description')) data.description = optText(body.description, 'Description') ?? '';

  for (const key of OPTIONAL_TEXT) {
    if (has(key)) data[key] = optText(body[key], key);
  }
  if (typeof data.colorHex === 'string' && !/^#[0-9a-f]{6}$/i.test(data.colorHex)) {
    throw new ProductInputError('Colour code must look like #8B1E2E');
  }

  for (const key of BOOLEAN_FIELDS) {
    if (has(key)) data[key] = Boolean(body[key]);
  }

  if (has('badgeId')) {
    const badgeId = optText(body.badgeId, 'Card badge');
    if (badgeId && !(await tx.productBadge.findUnique({ where: { id: badgeId } }))) {
      throw new ProductInputError('That card badge no longer exists; pick another one');
    }
    data.badgeId = badgeId;
  }

  if (has('rating')) data.rating = num(body.rating, 'Rating', { min: 0, max: 5 });
  if (has('reviewCount')) data.reviewCount = num(body.reviewCount, 'Review count', { integer: true, min: 0 });

  return data;
}

interface ImageInput {
  url: string;
  altText: string | null;
  mediaType: string;
}

function parseImages(raw: unknown): ImageInput[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) throw new ProductInputError('Photos must be a list');
  return raw.map((item, i) => {
    const url = reqText((item as Body)?.url, `Photo ${i + 1} URL`);
    if (!isValidImageUrl(url)) throw new ProductInputError(`Photo ${i + 1} must be an http(s) link or an uploaded file`);
    const mediaType = optText((item as Body)?.mediaType, 'Media type') ?? 'IMAGE';
    if (!['IMAGE', 'VIDEO', 'MODEL3D'].includes(mediaType)) throw new ProductInputError(`Photo ${i + 1} has an unknown type`);
    return { url, altText: optText((item as Body)?.altText, 'Alt text'), mediaType };
  });
}

interface VariantInput {
  id: string | null;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  sku: string | null;
  stock: number;
  priceDelta: number;
  imageUrl: string | null;
}

function parseVariants(raw: unknown): VariantInput[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) throw new ProductInputError('Variants must be a list');
  return raw.map((item, i) => {
    const v = (item ?? {}) as Body;
    const label = `Variant ${i + 1}`;
    const size = optText(v.size, `${label} size`);
    const color = optText(v.color, `${label} colour`);
    if (!size && !color) throw new ProductInputError(`${label} needs a size/option or a colour`);
    const colorHex = optText(v.colorHex, `${label} colour code`);
    if (colorHex && !/^#[0-9a-f]{6}$/i.test(colorHex)) throw new ProductInputError(`${label} colour code must look like #8B1E2E`);
    const imageUrl = optText(v.imageUrl, `${label} image`);
    if (imageUrl && !isValidImageUrl(imageUrl)) throw new ProductInputError(`${label} image must be an http(s) link`);
    return {
      id: optText(v.id, `${label} id`),
      size,
      color,
      colorHex,
      sku: optText(v.sku, `${label} SKU`),
      stock: num(v.stock, `${label} stock`, { integer: true, min: 0 })!,
      priceDelta: num(v.priceDelta ?? 0, `${label} price change`, { optional: true }) ?? 0,
      imageUrl,
    };
  });
}

async function replaceImages(tx: Tx, productId: string, images: ImageInput[]) {
  await tx.media.deleteMany({ where: { productId } });
  for (let i = 0; i < images.length; i++) {
    await tx.media.create({ data: { productId, ...images[i], displayOrder: i + 1 } });
  }
}

async function syncVariants(tx: Tx, productId: string, productSku: string, variants: VariantInput[]) {
  const existing = await tx.variant.findMany({ where: { productId }, select: { id: true } });
  const existingIds = new Set(existing.map((v) => v.id));
  const keepIds = variants.map((v) => v.id).filter((id): id is string => !!id && existingIds.has(id));

  // Removed variants: cart items referencing them fall back to the base product (onDelete: SetNull).
  await tx.variant.deleteMany({ where: { productId, id: { notIn: keepIds } } });

  for (let i = 0; i < variants.length; i++) {
    const v = variants[i];
    const data = {
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      stock: v.stock,
      priceDelta: v.priceDelta,
      imageUrl: v.imageUrl,
      sku: v.sku ?? `${productSku}-V${i + 1}-${randomSuffix()}`,
    };
    if (v.id && existingIds.has(v.id)) {
      await tx.variant.update({ where: { id: v.id }, data });
    } else {
      await tx.variant.create({ data: { ...data, productId } });
    }
  }
}

interface CollectionInput {
  collectionId: string;
  /** 1-based place in the row's hand-picked list; null keeps the current place (or appends). */
  position: number | null;
}

function parseCollections(raw: unknown): CollectionInput[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) throw new ProductInputError('Homepage rows must be a list');
  const seen = new Set<string>();
  const out: CollectionInput[] = [];
  for (const item of raw) {
    const collectionId = reqText((item as Body)?.collectionId, 'Homepage row');
    if (seen.has(collectionId)) continue;
    seen.add(collectionId);
    const position = num((item as Body)?.position, 'Row position', { integer: true, min: 1, optional: true });
    out.push({ collectionId, position });
  }
  return out;
}

/**
 * Makes the product a hand-picked member of exactly the given homepage rows,
 * placing it at the requested position and renumbering each row 1..n.
 */
async function syncCollections(tx: Tx, productId: string, wanted: CollectionInput[]) {
  const ids = wanted.map((w) => w.collectionId);
  const found = await tx.homeCollection.count({ where: { id: { in: ids } } });
  if (found !== ids.length) throw new ProductInputError('One of the chosen homepage rows no longer exists');

  await tx.homeCollectionItem.deleteMany({ where: { productId, collectionId: { notIn: ids } } });

  for (const w of wanted) {
    const items = await tx.homeCollectionItem.findMany({
      where: { collectionId: w.collectionId },
      orderBy: { position: 'asc' },
    });
    const currentIndex = items.findIndex((i) => i.productId === productId);
    const order = items.filter((i) => i.productId !== productId).map((i) => i.productId);
    const index =
      w.position !== null
        ? Math.min(w.position - 1, order.length)
        : currentIndex >= 0
          ? currentIndex
          : order.length;
    order.splice(index, 0, productId);

    for (let i = 0; i < order.length; i++) {
      await tx.homeCollectionItem.upsert({
        where: { collectionId_productId: { collectionId: w.collectionId, productId: order[i] } },
        create: { collectionId: w.collectionId, productId: order[i], position: i + 1 },
        update: { position: i + 1 },
      });
    }
  }
}

/** Creates (productId = null) or updates a product with its photos, variants, parameters and homepage rows. */
export async function saveProduct(tx: Tx, productId: string | null, body: Body) {
  const data = await buildProductData(tx, body, productId ? 'update' : 'create');
  const images = parseImages(body.images);
  const variants = parseVariants(body.variants);
  const collections = parseCollections(body.collections);

  const product = productId
    ? await tx.product.update({ where: { id: productId }, data })
    : await tx.product.create({ data: data as Prisma.ProductUncheckedCreateInput });

  if (images) await replaceImages(tx, product.id, images);
  if (variants) await syncVariants(tx, product.id, product.sku, variants);
  if (collections) await syncCollections(tx, product.id, collections);

  if ('attributes' in body) {
    // Read inside the transaction (not the cache) so a just-edited parameter is respected.
    const defs = (await tx.productAttribute.findMany()).map(toAttributeDef);
    let values;
    try {
      values = validateAttributeValues(defs, product.categoryId, body.attributes, parseAttributeValues(product.attributesJson));
    } catch (e) {
      throw new ProductInputError((e as Error).message);
    }
    await tx.product.update({
      where: { id: product.id },
      data: { attributesJson: Object.keys(values).length ? JSON.stringify(values) : null },
    });
  }

  return tx.product.findUniqueOrThrow({ where: { id: product.id }, include: PRODUCT_INCLUDE });
}

/** Maps validation and Prisma errors to friendly JSON responses. */
export function productErrorResponse(error: unknown, action: string): NextResponse {
  if (error instanceof ProductInputError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = String((error.meta?.target as string[] | string | undefined) ?? '');
      const field = target.includes('slug') ? 'URL slug' : target.includes('sku') ? 'SKU' : 'value';
      return NextResponse.json(
        { error: `That ${field} is already used by another product or variant` },
        { status: 409 }
      );
    }
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
  }
  console.error(`Error trying to ${action}:`, error);
  return NextResponse.json({ error: `Could not ${action}. Please try again.` }, { status: 500 });
}
