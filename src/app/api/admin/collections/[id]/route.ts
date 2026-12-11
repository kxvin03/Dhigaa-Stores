import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { CATALOG_TAG } from '@/lib/cacheTags';
import { inputErrorResponse, readJsonObject } from '@/lib/formInput';
import {
  parseCollectionInput,
  removeCollectionFromLayout,
  setCollectionVisible,
  toCollectionData,
} from '@/lib/homeCollectionsServer';

type Params = { params: { id: string } };

/** Body: any of { title, subtitle, rule, ruleValue, maxItems, viewAllHref, visible }. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const existing = await prisma.homeCollection.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: 'Row not found' }, { status: 404 });
    const body = await readJsonObject(req);
    const data = await parseCollectionInput(body, existing);
    const row = await prisma.homeCollection.update({ where: { id: existing.id }, data, include: { items: true } });
    if ('visible' in body) await setCollectionVisible(row.key, Boolean(body.visible));
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'UPDATE', 'HomeCollection', row.id, row.title);
    return NextResponse.json({ success: true, collection: toCollectionData(row) });
  } catch (error) {
    return inputErrorResponse(error, 'save the row');
  }
}

/** Deletes a row (products are untouched) and removes it from the homepage layout. */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const row = await prisma.homeCollection.delete({ where: { id: params.id } });
    await removeCollectionFromLayout(row.key);
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'DELETE', 'HomeCollection', row.id, row.title);
    return NextResponse.json({ success: true });
  } catch (error) {
    return inputErrorResponse(error, 'delete the row', { notFound: 'Row not found' });
  }
}
