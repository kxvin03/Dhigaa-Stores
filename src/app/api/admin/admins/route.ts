import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { ADMIN_SELECT, roleText } from '@/lib/adminAccounts';
import { emailText, InputError, inputErrorResponse, readJsonObject, reqText } from '@/lib/formInput';
import { passwordText } from '@/lib/passwordPolicy';

export const dynamic = 'force-dynamic';

/** Owner only: every admin account. */
export async function GET() {
  const auth = await requireAdmin({ owner: true });
  if ('error' in auth) return auth.error;

  const admins = await prisma.adminUser.findMany({ select: ADMIN_SELECT, orderBy: [{ role: 'asc' }, { name: 'asc' }] });
  return NextResponse.json({ admins, currentAdminId: auth.session.id });
}

/** Owner only: create an admin with a temporary password (must be changed at first sign-in). */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin({ owner: true });
  if ('error' in auth) return auth.error;

  try {
    const body = await readJsonObject(req);
    const email = emailText(body.email)!;
    const name = reqText(body.name, 'Name', { max: 80 });
    const role = roleText(body.role ?? 'STAFF');
    const password = passwordText(body.password, 'Temporary password');

    if (await prisma.adminUser.findUnique({ where: { email } })) {
      throw new InputError('An admin with this email already exists');
    }

    const admin = await prisma.adminUser.create({
      data: { email, name, role, passwordHash: await hashPassword(password), mustChangePassword: true },
      select: ADMIN_SELECT,
    });
    await auditAdmin(auth.session, 'CREATE', 'AdminUser', admin.id, `${email} as ${role}`);
    return NextResponse.json({ success: true, admin });
  } catch (error) {
    return inputErrorResponse(error, 'create the admin');
  }
}
