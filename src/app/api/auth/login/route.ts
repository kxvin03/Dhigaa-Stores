import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/prisma';
import { verifyPassword, signToken, hashPassword } from '@/lib/auth';
import { rateLimit } from '@/lib/rateLimit';

// Compared against when the email is unknown, so "no such user" takes as long as
// "wrong password" (no account enumeration by timing). Created once, on first use.
let dummyHash: Promise<string> | null = null;

export async function POST(req: NextRequest) {
  // 10 attempts per 10 minutes per IP slows password guessing to a crawl.
  const limited = await rateLimit(req, 'login', {
    limit: 10,
    windowSec: 600,
    message: 'Too many sign-in attempts. Please wait 10 minutes and try again.',
  });
  if (limited) return limited;

  try {
    const { email, password } = await req.json().catch(() => ({}));

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      dummyHash ??= hashPassword(randomUUID());
      await verifyPassword(password, await dummyHash);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      mustChangePassword: user.mustChangePassword,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
        loyaltyTier: user.loyaltyTier,
        loyaltyPoints: user.loyaltyPoints,
      },
    });

    response.cookies.set('dhigaa_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred during authentication' },
      { status: 500 }
    );
  }
}

