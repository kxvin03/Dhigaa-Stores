import { InputError } from './formInput';
import { ADMIN_ROLES, type AdminRole } from './adminSession';

/** Admin fields safe to send to the console (never the password hash). */
export const ADMIN_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

export function roleText(value: unknown): AdminRole {
  if (!ADMIN_ROLES.includes(value as AdminRole)) throw new InputError('Role must be Owner or Staff');
  return value as AdminRole;
}
