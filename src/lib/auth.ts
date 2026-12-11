import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

// Dev-only fallback so `npm run dev` works without a .env. Never used in production.
const DEV_ONLY_SECRET = 'dev-only-insecure-jwt-secret-change-me-0000000000';

/**
 * Resolved on first use (not at import) so `next build` works without secrets.
 * In production a missing or short JWT_SECRET is a hard error: a guessable
 * secret would let anyone forge an admin session.
 */
export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set to a random string of at least 32 characters');
  }
  return secret || DEV_ONLY_SECRET;
}

export interface UserSessionPayload {
  id: string;
  email: string;
  name: string;
  role: 'CUSTOMER' | 'ADMIN' | 'STAFF';
  mustChangePassword?: boolean;
}

export async function hashPassword(plain: string): Promise<string> {
  return await bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(plain, hash);
}

export function signToken(payload: UserSessionPayload): string {
  return jwt.sign(payload, jwtSecret(), { algorithm: 'HS256', expiresIn: '7d' });
}

export function verifyToken(token: string): UserSessionPayload | null {
  let secret: string;
  try {
    secret = jwtSecret();
  } catch (err) {
    console.error(err);
    return null;
  }
  try {
    return jwt.verify(token, secret, { algorithms: ['HS256'] }) as UserSessionPayload;
  } catch (err) {
    return null;
  }
}

export async function getSession(): Promise<UserSessionPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get('dhigaa_session')?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  return await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      mustChangePassword: true,
      loyaltyTier: true,
      loyaltyPoints: true,
      addresses: true,
    },
  });
}

