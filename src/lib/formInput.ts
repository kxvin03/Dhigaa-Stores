/**
 * Small server-side validation helpers for public forms (bookings, enquiries)
 * and admin edits (bookings, coupons). Throw `InputError` with a message that
 * is safe to show to the person filling in the form; `inputErrorResponse`
 * turns it (and common Prisma errors) into a JSON response.
 */
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';

export { todayInIndia, addDays } from './dates';

export class InputError extends Error {}

type TextOpts = { max?: number; min?: number };

export function optText(value: unknown, label: string, opts: TextOpts = {}): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new InputError(`${label} must be text`);
  }
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  if (opts.max !== undefined && trimmed.length > opts.max) {
    throw new InputError(`${label} is too long (max ${opts.max} characters)`);
  }
  if (opts.min !== undefined && trimmed.length < opts.min) {
    throw new InputError(`${label} is too short (at least ${opts.min} characters)`);
  }
  return trimmed;
}

export function reqText(value: unknown, label: string, opts: TextOpts = {}): string {
  const text = optText(value, label, opts);
  if (!text) throw new InputError(`${label} is required`);
  return text;
}

/** Accepts +91 98765 43210, 098765-43210, etc. Stores the trimmed original. */
export function phoneText(value: unknown, label = 'Phone number', required = true): string | null {
  const text = required ? reqText(value, label, { max: 20 }) : optText(value, label, { max: 20 });
  if (!text) return null;
  if (!/^\+?[0-9\s\-()]+$/.test(text)) throw new InputError(`${label} can only contain digits, spaces and +`);
  const digits = text.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) throw new InputError(`${label} must have 10 to 15 digits`);
  return text;
}

export function emailText(value: unknown, label = 'Email', required = true): string | null {
  const text = required ? reqText(value, label, { max: 254 }) : optText(value, label, { max: 254 });
  if (!text) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) throw new InputError(`${label} doesn't look like a valid email address`);
  return text.toLowerCase();
}

/**
 * Validates a calendar date in YYYY-MM-DD form. `notBefore` / `notAfter` are
 * YYYY-MM-DD strings (string comparison works for this format).
 */
export function dateText(
  value: unknown,
  label: string,
  opts: { required?: boolean; notBefore?: string; notAfter?: string } = {}
): string | null {
  const text = opts.required === false ? optText(value, label, { max: 10 }) : reqText(value, label, { max: 10 });
  if (!text) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new InputError(`${label} must be a date in YYYY-MM-DD format`);
  const parsed = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text) {
    throw new InputError(`${label} is not a real calendar date`);
  }
  if (opts.notBefore && text < opts.notBefore) throw new InputError(`${label} cannot be in the past`);
  if (opts.notAfter && text > opts.notAfter) throw new InputError(`${label} is too far in the future`);
  return text;
}

export function numberValue(
  value: unknown,
  label: string,
  opts: { integer?: boolean; min?: number; max?: number; optional?: boolean } = {}
): number | null {
  if (value === null || value === undefined || value === '') {
    if (opts.optional) return null;
    throw new InputError(`${label} is required`);
  }
  const n = Number(value);
  if (!Number.isFinite(n)) throw new InputError(`${label} must be a number`);
  if (opts.integer && !Number.isInteger(n)) throw new InputError(`${label} must be a whole number`);
  if (opts.min !== undefined && n < opts.min) throw new InputError(`${label} cannot be less than ${opts.min}`);
  if (opts.max !== undefined && n > opts.max) throw new InputError(`${label} cannot be more than ${opts.max}`);
  return n;
}

export function oneOf<T extends string>(value: unknown, label: string, allowed: readonly T[]): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw new InputError(`${label} must be one of: ${allowed.join(', ')}`);
  }
  return value as T;
}

/** Reads a JSON object body, rejecting anything else with a friendly 400. */
export async function readJsonObject(req: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new InputError('Request body must be valid JSON');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new InputError('Request body must be a JSON object');
  }
  return body as Record<string, unknown>;
}

/** Maps validation and Prisma errors to friendly JSON responses. */
export function inputErrorResponse(
  error: unknown,
  action: string,
  messages: { notFound?: string; conflict?: string } = {}
): NextResponse {
  if (error instanceof InputError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: messages.conflict ?? 'That value is already in use' }, { status: 409 });
    }
    if (error.code === 'P2025') {
      return NextResponse.json({ error: messages.notFound ?? 'Record not found' }, { status: 404 });
    }
  }
  console.error(`Error trying to ${action}:`, error);
  return NextResponse.json({ error: `Could not ${action}. Please try again.` }, { status: 500 });
}
