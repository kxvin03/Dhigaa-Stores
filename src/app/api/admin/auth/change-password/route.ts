import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { rateLimit } from '@/lib/rateLimit';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { InputError, inputErrorResponse, readJsonObject } from '@/lib/formInput';
import { passwordText } from '@/lib/passwordPolicy';

export async function POST(req: NextRequest) {
  const auth = await requireAdmin({ allowPasswordChangePending: true });
  if ('error' in auth) return auth.error;

  const limited = await rateLimit(
    req,
    'admin-change-password',
    { limit: 5, windowSec: 900, message: 'Too many attempts. Please wait 15 minutes and try again.' },
    auth.session.id
  );
  if (limited) return limited;

  try {
    const body = await readJsonObject(req);
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = passwordText(body.newPassword, 'New password');
    if (newPassword === currentPassword) throw new InputError('New password must be different from the current one');

    const admin = await prisma.adminUser.findUniqueOrThrow({ where: { id: auth.session.id } });
    if (!(await verifyPassword(currentPassword, admin.passwordHash))) {
      return NextResponse.json({ error: 'Current password does not match' }, { status: 400 });
    }

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false },
    });
    await auditAdmin(auth.session, 'CHANGE_PASSWORD', 'AdminUser', admin.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return inputErrorResponse(error, 'update your password');
  }
}
