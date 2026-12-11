import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/adminSession';

export const dynamic = 'force-dynamic';

/** The signed-in admin, or { admin: null }. */
export async function GET() {
  const admin = await getAdminSession();
  return NextResponse.json({ admin });
}
