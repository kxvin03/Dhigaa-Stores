import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { requireAdmin } from '@/lib/adminAuth';
import { auditAdmin } from '@/lib/adminSession';
import { InputError, inputErrorResponse, readJsonObject, reqText } from '@/lib/formInput';
import { passwordText } from '@/lib/passwordPolicy';
import { ADMIN_SELECT, roleText } from '@/lib/adminAccounts';

type Params = { params: { id: string } };

/** Throws if the change would leave the store with no active Owner. */
async function assertOwnerRemains(adminId: string) {
  const others = await prisma.adminUser.count({ where: { role: 'OWNER', isActive: true, id: { not: adminId } } });
  if (others === 0) throw new InputError('The store needs at least one active Owner');
}

/**
 * Owner only. Body (any subset): { name, role, isActive, password }.
 * Setting `password` resets it to a temporary one the admin must change.
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin({ owner: true });
  if ('error' in auth) return auth.error;

  try {
    const body = await readJsonObject(req);
    const target = await prisma.adminUser.findUnique({ where: { id: params.id } });
    if (!target) return NextResponse.json({ error: 'Admin not found' }, { status: 404 });
    const isSelf = target.id === auth.session.id;

    const data: Record<string, unknown> = {};
    const changes: string[] = [];
    if ('name' in body) data.name = reqText(body.name, 'Name', { max: 80 });
    if ('role' in body) {
      const role = roleText(body.role);
      if (role !== target.role) {
        if (isSelf) throw new InputError("You can't change your own role");
        if (target.role === 'OWNER') await assertOwnerRemains(target.id);
        data.role = role;
        changes.push(`role → ${role}`);
      }
    }
    if ('isActive' in body) {
      const isActive = Boolean(body.isActive);
      if (isActive !== target.isActive) {
        if (isSelf) throw new InputError("You can't deactivate your own account");
        if (!isActive && target.role === 'OWNER') await assertOwnerRemains(target.id);
        data.isActive = isActive;
        changes.push(isActive ? 'activated' : 'deactivated');
      }
    }
    if ('password' in body && body.password) {
      data.passwordHash = await hashPassword(passwordText(body.password, 'Temporary password'));
      data.mustChangePassword = true;
      changes.push('password reset');
    }

    const admin = await prisma.adminUser.update({ where: { id: target.id }, data, select: ADMIN_SELECT });
    if (changes.length) await auditAdmin(auth.session, 'UPDATE', 'AdminUser', admin.id, `${admin.email}: ${changes.join(', ')}`);
    return NextResponse.json({ success: true, admin });
  } catch (error) {
    return inputErrorResponse(error, 'update the admin');
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const auth = await requireAdmin({ owner: true });
  if ('error' in auth) return auth.error;

  try {
    const target = await prisma.adminUser.findUnique({ where: { id: params.id } });
    if (!target) return NextResponse.json({ error: 'Admin not found' }, { status: 404 });
    if (target.id === auth.session.id) throw new InputError("You can't delete your own account");
    if (target.role === 'OWNER' && target.isActive) await assertOwnerRemains(target.id);

    await prisma.adminUser.delete({ where: { id: target.id } });
    await auditAdmin(auth.session, 'DELETE', 'AdminUser', target.id, target.email);
    return NextResponse.json({ success: true });
  } catch (error) {
    return inputErrorResponse(error, 'delete the admin');
  }
}
