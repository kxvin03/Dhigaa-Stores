import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/prisma';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { rateLimit } from '@/lib/rateLimit';
import { setAdminCookie, signAdminToken } from '@/lib/adminSession';

// Compared against when the email is unknown, so "no such admin" takes as long
// as "wrong password" (no account enumeration by timing).
let dummyHash: Promise<string> | null = null;

/** Admin sign-in. Uses AdminUser only: customer accounts can never sign in here. */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, 'admin-login', {
    limit: 8,
    windowSec: 900,
    message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
  });
  if (limited) return limited;

  try {
    const { email, password } = await req.json().catch(() => ({}));
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const admin = await prisma.adminUser.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!admin) {
      dummyHash ??= hashPassword(randomUUID());
      await verifyPassword(password, await dummyHash);
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }
    if (!(await verifyPassword(password, admin.passwordHash))) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }
    if (!admin.isActive) {
      return NextResponse.json({ error: 'This admin account has been deactivated. Contact the store owner.' }, { status: 403 });
    }

    await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

    const res = NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        mustChangePassword: admin.mustChangePassword,
      },
    });
    setAdminCookie(res, signAdminToken(admin.id));
    return res;
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: 'Could not sign in. Please try again.' }, { status: 500 });
  }
}
