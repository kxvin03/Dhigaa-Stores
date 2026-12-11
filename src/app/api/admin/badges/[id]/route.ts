import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { CATALOG_TAG } from '@/lib/cacheTags';
import { parseBadgeInput } from '@/lib/badgeInput';
import { inputErrorResponse, readJsonObject } from '@/lib/formInput';

type Params = { params: { id: string } };

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const data = parseBadgeInput(await readJsonObject(req), false);
    const badge = await prisma.productBadge.update({ where: { id: params.id }, data });
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'UPDATE', 'ProductBadge', badge.id, badge.label);
    return NextResponse.json({ success: true, badge });
  } catch (error) {
    return inputErrorResponse(error, 'save the badge', { notFound: 'Badge not found' });
  }
}

/** Deletes a badge; products that used it simply show no badge (onDelete: SetNull). */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const badge = await prisma.productBadge.delete({ where: { id: params.id } });
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'DELETE', 'ProductBadge', badge.id, badge.label);
    return NextResponse.json({ success: true });
  } catch (error) {
    return inputErrorResponse(error, 'delete the badge', { notFound: 'Badge not found' });
  }
}
