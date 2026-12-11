import { NextResponse } from 'next/server';
import { getAdminSession, type AdminSession } from './adminSession';

/**
 * Guards admin API routes. Returns either the admin session or a ready-made
 * error response (401 when not signed in as an admin, 403 when the route is
 * Owner-only or the admin must change their temporary password first).
 *
 *   const auth = await requireAdmin();               // Owner or Staff
 *   const auth = await requireAdmin({ owner: true }); // Owner only
 *   if ('error' in auth) return auth.error;
 */
export async function requireAdmin(
  opts: { owner?: boolean; allowPasswordChangePending?: boolean } = {}
): Promise<{ session: AdminSession } | { error: NextResponse }> {
  const session = await getAdminSession();
  if (!session) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  if (session.mustChangePassword && !opts.allowPasswordChangePending) {
    return {
      error: NextResponse.json({ error: 'Please change your temporary password first' }, { status: 403 }),
    };
  }
  if (opts.owner && session.role !== 'OWNER') {
    return { error: NextResponse.json({ error: 'Only the store owner can do this' }, { status: 403 }) };
  }
  return { session };
}
