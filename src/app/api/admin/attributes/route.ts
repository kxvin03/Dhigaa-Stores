import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { CATALOG_TAG } from '@/lib/cacheTags';
import { parseAttributeDefInput, toAttributeDef } from '@/lib/attributesServer';
import { inputErrorResponse, readJsonObject } from '@/lib/formInput';

export const dynamic = 'force-dynamic';

/** Every product parameter (built-in and custom, active or not), plus categories for the editor. */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  const [rows, categories] = await Promise.all([
    prisma.productAttribute.findMany({ orderBy: [{ displayOrder: 'asc' }, { label: 'asc' }] }),
    prisma.category.findMany({ select: { id: true, name: true, slug: true }, orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }] }),
  ]);
  return NextResponse.json({ attributes: rows.map(toAttributeDef), categories });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await readJsonObject(req);
    const data = await parseAttributeDefInput(body, null);
    if (!('displayOrder' in data)) {
      const last = await prisma.productAttribute.aggregate({ _max: { displayOrder: true } });
      data.displayOrder = (last._max.displayOrder ?? 0) + 1;
    }
    const row = await prisma.productAttribute.create({ data: data as any });
    revalidateTag(CATALOG_TAG);
    await auditAdmin(auth.session, 'CREATE', 'ProductAttribute', row.id, row.label);
    return NextResponse.json({ success: true, attribute: toAttributeDef(row) });
  } catch (error) {
    return inputErrorResponse(error, 'create the parameter', { conflict: 'A parameter with that key already exists' });
  }
}
