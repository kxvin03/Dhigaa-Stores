/**
 * Admin sessions, kept apart from customer sessions.
 *
 * - Own table (AdminUser), own cookie (ADMIN_COOKIE), own token audience: a
 *   customer token can never be used as an admin token, or the other way round.
 * - Every request re-reads the AdminUser row, so deactivating an admin or
 *   changing their role takes effect immediately.
 */
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { jwtSecret } from './auth';
import { prisma } from './prisma';

export const ADMIN_COOKIE = 'dhigaa_admin_session';
const AUDIENCE = 'dhigaa-admin';
const SESSION_HOURS = 12;

export type AdminRole = 'OWNER' | 'STAFF';
export const ADMIN_ROLES: AdminRole[] = ['OWNER', 'STAFF'];

export interface AdminSession {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  mustChangePassword: boolean;
}

export function signAdminToken(adminId: string): string {
  return jwt.sign({ sub: adminId }, jwtSecret(), {
    algorithm: 'HS256',
    audience: AUDIENCE,
    expiresIn: `${SESSION_HOURS}h`,
  });
}

function adminIdFromToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, jwtSecret(), { algorithms: ['HS256'], audience: AUDIENCE });
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

/** The signed-in, active admin, or null. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const id = adminIdFromToken(token);
  if (!id) return null;
  const admin = await prisma.adminUser.findUnique({ where: { id } });
  if (!admin || !admin.isActive) return null;
  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role === 'OWNER' ? 'OWNER' : 'STAFF',
    mustChangePassword: admin.mustChangePassword,
  };
}

export function setAdminCookie(res: NextResponse, token: string) {
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export function clearAdminCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    expires: new Date(0),
  });
}

/** Writes an audit trail entry; never fails the request. */
export async function auditAdmin(admin: AdminSession, action: string, entity: string, entityId?: string, details?: string) {
  try {
    await prisma.auditLog.create({
      data: { staffName: `${admin.name} <${admin.email}>`, action, entity, entityId, details },
    });
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}
