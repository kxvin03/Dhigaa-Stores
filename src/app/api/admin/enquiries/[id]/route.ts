import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { inputErrorResponse, oneOf, readJsonObject } from '@/lib/formInput';

const ENQUIRY_STATUSES = ['NEW', 'CONTACTED', 'RESOLVED'] as const;

type Params = { params: { id: string } };

/** Update a contact enquiry's status: { status: NEW | CONTACTED | RESOLVED }. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await readJsonObject(req);
    const status = oneOf(body.status, 'Status', ENQUIRY_STATUSES);
    const enquiry = await prisma.enquiry.update({ where: { id: params.id }, data: { status } });
    return NextResponse.json({ success: true, enquiry });
  } catch (error) {
    return inputErrorResponse(error, 'update the enquiry', { notFound: 'Enquiry not found' });
  }
}
