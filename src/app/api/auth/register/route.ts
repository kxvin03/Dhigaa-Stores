import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { rateLimit } from '@/lib/rateLimit';
import {
  emailText,
  inputErrorResponse,
  phoneText,
  readJsonObject,
  reqText,
} from '@/lib/formInput';
import { passwordText } from '@/lib/passwordPolicy';

export async function POST(req: NextRequest) {
  // 5 sign-ups per hour per IP stops scripted account creation.
  const limited = await rateLimit(req, 'register', {
    limit: 5,
    windowSec: 3600,
    message: 'Too many sign-ups from this network. Please try again later.',
  });
  if (limited) return limited;

  try {
    const body = await readJsonObject(req);
    const name = reqText(body.name, 'Name', { max: 100 });
    const email = emailText(body.email) as string;
    const phone = phoneText(body.phone, 'Phone number', false);
    const password = passwordText(body.password);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 400 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash: await hashPassword(password),
        role: 'CUSTOMER',
        loyaltyTier: 'SILVER',
        loyaltyPoints: 100, // 100 welcome bonus points
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return inputErrorResponse(error, 'create your account', {
      conflict: 'An account with this email already exists',
    });
  }
}
