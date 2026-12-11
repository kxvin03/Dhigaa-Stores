import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { toAttributeDef } from '@/lib/attributesServer';
import { ensureDefaultCollections, toCollectionData } from '@/lib/homeCollectionsServer';

export const dynamic = 'force-dynamic';

/** What the product editor needs: active parameters, active card badges and homepage rows. */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    await ensureDefaultCollections();
    const [attributes, badges, collections] = await Promise.all([
      prisma.productAttribute.findMany({ where: { isActive: true }, orderBy: [{ displayOrder: 'asc' }, { label: 'asc' }] }),
      prisma.productBadge.findMany({ where: { isActive: true }, orderBy: [{ displayOrder: 'asc' }, { label: 'asc' }] }),
      prisma.homeCollection.findMany({ include: { items: true }, orderBy: { createdAt: 'asc' } }),
    ]);
    return NextResponse.json({
      attributes: attributes.map(toAttributeDef),
      badges: badges.map(({ id, label, bgColor, textColor }) => ({ id, label, bgColor, textColor })),
      collections: collections.map((c) => {
        const { productIds, ...rest } = toCollectionData(c);
        return { ...rest, pickedCount: productIds.length };
      }),
    });
  } catch (error) {
    console.error('Error loading catalog setup:', error);
    return NextResponse.json({ error: 'Could not load parameters and rows' }, { status: 500 });
  }
}
