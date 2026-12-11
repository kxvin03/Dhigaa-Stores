import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { CATALOG_TAG } from '@/lib/cacheTags';
import { parseAttributeDefInput, toAttributeDef } from '@/lib/attributesServer';
import { InputError, inputErrorResponse, readJsonObject } from '@/lib/formInput';

type Params = { params: { id: string } };

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const existing = await prisma.productAttribute.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: 'Parameter not found' }, { status: 404 });
    const data = await parseAttributeDefInput(await readJsonObject(req), existing);
    const row = await prisma.productAttribute.update({ where: { id: existing.id }, data });
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'UPDATE', 'ProductAttribute', row.id, row.label);
    return NextResponse.json({ success: true, attribute: toAttributeDef(row) });
  } catch (error) {
    return inputErrorResponse(error, 'save the parameter');
  }
}

/** Deletes a custom parameter. Products keep no trace of it on the store (stale values are ignored). */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const existing = await prisma.productAttribute.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: 'Parameter not found' }, { status: 404 });
    if (existing.isBuiltIn) throw new InputError("Built-in parameters can't be deleted; turn them off instead");
    await prisma.productAttribute.delete({ where: { id: existing.id } });
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'DELETE', 'ProductAttribute', existing.id, existing.label);
    return NextResponse.json({ success: true });
  } catch (error) {
    return inputErrorResponse(error, 'delete the parameter');
  }
}
