import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { parseBadgeInput } from '@/lib/badgeInput';
import { inputErrorResponse, readJsonObject } from '@/lib/formInput';

export const dynamic = 'force-dynamic';

/** Card badges with the number of products using each. */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  const badges = await prisma.productBadge.findMany({
    orderBy: [{ displayOrder: 'asc' }, { label: 'asc' }],
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({
    badges: badges.map(({ _count, ...b }) => ({ ...b, productCount: _count.products })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const data = parseBadgeInput(await readJsonObject(req), true);
    if (!('displayOrder' in data)) {
      const last = await prisma.productBadge.aggregate({ _max: { displayOrder: true } });
      data.displayOrder = (last._max.displayOrder ?? 0) + 1;
    }
    const badge = await prisma.productBadge.create({ data: data as any });
    await auditAdmin(auth.session, 'CREATE', 'ProductBadge', badge.id, badge.label);
    return NextResponse.json({ success: true, badge: { ...badge, productCount: 0 } });
  } catch (error) {
    return inputErrorResponse(error, 'create the badge');
  }
}
