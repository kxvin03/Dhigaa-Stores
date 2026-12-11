import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { CATALOG_TAG } from '@/lib/catalogServer';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { productErrorResponse, saveProduct } from '@/lib/productInput';

type Params = { params: { id: string } };

/** Update any product field, its photos and its variants. Only keys sent are changed. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const product = await prisma.$transaction((tx) => saveProduct(tx, params.id, body));
    revalidateTag(CATALOG_TAG);
    return NextResponse.json({ success: true, product });
  } catch (error) {
    return productErrorResponse(error, 'save the product');
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    // Order history must keep pointing at the product, so sold products can only be hidden.
    const orderCount = await prisma.orderItem.count({ where: { productId: params.id } });
    if (orderCount > 0) {
      return NextResponse.json(
        {
          error: `This product appears in ${orderCount} order(s), so it can't be deleted. Hide it instead to remove it from the store.`,
        },
        { status: 409 }
      );
    }

    await prisma.product.delete({ where: { id: params.id } });
    revalidateTag(CATALOG_TAG);
    return NextResponse.json({ success: true });
  } catch (error) {
    return productErrorResponse(error, 'delete the product');
  }
}
