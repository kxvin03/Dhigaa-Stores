import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { CATALOG_TAG } from '@/lib/cacheTags';
import { inputErrorResponse, readJsonObject } from '@/lib/formInput';
import { replaceCollectionItems } from '@/lib/homeCollectionsServer';

type Params = { params: { id: string } };

/** Body: { productIds: string[] } — the row's hand-picked products, in display order. */
export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const row = await prisma.homeCollection.findUnique({ where: { id: params.id } });
    if (!row) return NextResponse.json({ error: 'Row not found' }, { status: 404 });
    const body = await readJsonObject(req);
    await replaceCollectionItems(row.id, body.productIds);
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'UPDATE_ITEMS', 'HomeCollection', row.id, `${row.title}: ${(body.productIds as unknown[]).length} products`);
    return NextResponse.json({ success: true });
  } catch (error) {
    return inputErrorResponse(error, 'save the row products');
  }
}
