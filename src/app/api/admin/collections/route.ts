import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { CATALOG_TAG } from '@/lib/cacheTags';
import { inputErrorResponse, readJsonObject } from '@/lib/formInput';
import { readStoreConfigFresh } from '@/lib/storeConfig';
import { toAttributeDef } from '@/lib/attributesServer';
import { collectionSectionId } from '@/lib/homeCollections';
import {
  addCollectionToLayout,
  ensureDefaultCollections,
  parseCollectionInput,
  toCollectionData,
} from '@/lib/homeCollectionsServer';

export const dynamic = 'force-dynamic';

/**
 * Homepage rows with their hand-picked products and homepage visibility, plus
 * what the row editor needs: categories, parameters and a light product list.
 */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    await ensureDefaultCollections();
    const [rows, config, categories, attributes, products] = await Promise.all([
      prisma.homeCollection.findMany({ include: { items: true }, orderBy: { createdAt: 'asc' } }),
      readStoreConfigFresh(),
      prisma.category.findMany({ select: { id: true, name: true, slug: true }, orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }] }),
      prisma.productAttribute.findMany({ orderBy: [{ displayOrder: 'asc' }, { label: 'asc' }] }),
      prisma.product.findMany({
        select: {
          id: true,
          name: true,
          sku: true,
          price: true,
          isPublished: true,
          category: { select: { name: true } },
          images: { select: { url: true }, orderBy: { displayOrder: 'asc' }, take: 1 },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const layout = config.settings.homeSections;
    const collections = rows.map((row) => {
      const index = layout.findIndex((s) => s.id === collectionSectionId(row.key));
      return {
        ...toCollectionData(row),
        visible: index >= 0 && layout[index].visible,
        layoutIndex: index,
      };
    });
    collections.sort((a, b) => (a.layoutIndex < 0 ? 999 : a.layoutIndex) - (b.layoutIndex < 0 ? 999 : b.layoutIndex));
    return NextResponse.json({
      collections,
      categories,
      attributes: attributes.map(toAttributeDef),
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        price: p.price,
        isPublished: p.isPublished,
        category: p.category.name,
        image: p.images[0]?.url ?? null,
      })),
    });
  } catch (error) {
    return inputErrorResponse(error, 'load homepage rows');
  }
}

/** Creates a row and adds it to the homepage layout (visible). */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    await ensureDefaultCollections();
    const data = await parseCollectionInput(await readJsonObject(req), null);
    const row = await prisma.homeCollection.create({ data: data as any, include: { items: true } });
    await addCollectionToLayout(row.key);
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'CREATE', 'HomeCollection', row.id, row.title);
    return NextResponse.json({ success: true, collection: toCollectionData(row) });
  } catch (error) {
    return inputErrorResponse(error, 'create the row');
  }
}
