import { NextRequest, NextResponse } from 'next/server';
import { getSession, hashPassword, verifyPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rateLimit';
import { InputError, inputErrorResponse, readJsonObject } from '@/lib/formInput';
import { passwordText } from '@/lib/passwordPolicy';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Per account: stops someone with a stolen session from guessing the current password.
    const limited = await rateLimit(
      req,
      'change-password',
      { limit: 5, windowSec: 900, message: 'Too many attempts. Please wait 15 minutes and try again.' },
      session.id
    );
    if (limited) return limited;

    const body = await readJsonObject(req);
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = passwordText(body.newPassword, 'New password');
    if (newPassword === currentPassword) {
      throw new InputError('New password must be different from the current one');
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const matches = await verifyPassword(currentPassword, user.passwordHash);
    if (!matches) {
      return NextResponse.json(
        { error: 'Current password does not match' },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(newPassword),
        mustChangePassword: false,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully. You now have full access.',
    });
  } catch (error) {
    return inputErrorResponse(error, 'update your password');
  }
}
