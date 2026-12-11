import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { PUBLIC_PRODUCT_INCLUDE, toPublicProducts } from '@/lib/catalogServer';

export const dynamic = 'force-dynamic';

const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 200;
const MAX_SEARCH_LENGTH = 80;

/**
 * Public catalogue. Optional filters: category, fabric, search, featured,
 * bestseller, festival, sort (price_asc | price_desc | new).
 * Paginated: `limit` (max 200) and `cursor` (the `nextCursor` of the previous page).
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const fabric = searchParams.get('fabric')?.slice(0, MAX_SEARCH_LENGTH);
    const search = searchParams.get('search')?.trim().slice(0, MAX_SEARCH_LENGTH);
    const featured = searchParams.get('featured');
    const bestSeller = searchParams.get('bestseller');
    const festival = searchParams.get('festival');
    const sort = searchParams.get('sort');
    const cursor = searchParams.get('cursor');
    const limitParam = Number(searchParams.get('limit'));
    const limit = Number.isInteger(limitParam) && limitParam > 0 ? Math.min(limitParam, MAX_LIMIT) : DEFAULT_LIMIT;

    const where: Prisma.ProductWhereInput = { isPublished: true };

    if (category) where.category = { slug: category.toLowerCase().slice(0, 80) };
    if (fabric) where.fabric = { contains: fabric };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
        { fabric: { contains: search } },
        { color: { contains: search } },
      ];
    }
    if (featured === 'true') where.isFeatured = true;
    if (bestSeller === 'true') where.isBestSeller = true;
    if (festival === 'true') where.isFestivalSpecial = true;

    // `id` as a tie-breaker keeps cursor pagination stable.
    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ createdAt: 'desc' }, { id: 'asc' }];
    if (sort === 'price_asc') orderBy = [{ price: 'asc' }, { id: 'asc' }];
    if (sort === 'price_desc') orderBy = [{ price: 'desc' }, { id: 'asc' }];

    const rows = await prisma.product.findMany({
      where,
      include: PUBLIC_PRODUCT_INCLUDE,
      orderBy,
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > limit;
    const products = await toPublicProducts(hasMore ? rows.slice(0, limit) : rows);

    return NextResponse.json(
      { products, nextCursor: hasMore ? products[products.length - 1].id : null },
      {
        headers: {
          // Shared by every shopper: let the CDN serve it for a minute, then
          // refresh in the background. Keeps DB load flat during traffic spikes.
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ products: [], nextCursor: null }, { status: 500 });
  }
}
