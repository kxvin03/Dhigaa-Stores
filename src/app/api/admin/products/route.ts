import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { CATALOG_TAG } from '@/lib/catalogServer';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { PRODUCT_INCLUDE, productErrorResponse, saveProduct } from '@/lib/productInput';

export const dynamic = 'force-dynamic';

/** All products (including hidden ones) plus categories, for the admin catalogue. */
export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({ include: PRODUCT_INCLUDE, orderBy: { createdAt: 'desc' } }),
      prisma.category.findMany({ orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }] }),
    ]);
    return NextResponse.json({ products, categories });
  } catch (error) {
    return productErrorResponse(error, 'load products');
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const product = await prisma.$transaction((tx) => saveProduct(tx, null, body));
    revalidateTag(CATALOG_TAG);
    return NextResponse.json({ success: true, product });
  } catch (error) {
    return productErrorResponse(error, 'create the product');
  }
}
