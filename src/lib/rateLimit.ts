/**
 * Fixed-window rate limiting for public API routes.
 *
 * Storage:
 * - If UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set, counts are
 *   kept in Upstash Redis (REST API, no extra dependency). Use this on Vercel,
 *   where each serverless instance has its own memory.
 * - Otherwise counts are kept in this process's memory (fine for local dev and
 *   a single long-running server; best-effort only on serverless).
 *
 *   const limited = await rateLimit(req, 'login', { limit: 10, windowSec: 600 });
 *   if (limited) return limited;
 */
import { NextResponse } from 'next/server';

type Options = { limit: number; windowSec: number; message?: string };

const memory = new Map<string, { count: number; resetAt: number }>();

/** Best guess at the caller's IP (Vercel and most proxies set x-forwarded-for). */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'local';
}

async function hitUpstash(key: string, windowSec: number): Promise<{ count: number; ttl: number } | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', key],
        ['EXPIRE', key, String(windowSec), 'NX'],
        ['TTL', key],
      ]),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: number }[];
    const count = Number(data[0]?.result);
    const ttl = Number(data[2]?.result);
    if (!Number.isFinite(count)) return null;
    return { count, ttl: ttl > 0 ? ttl : windowSec };
  } catch {
    // If Redis is unreachable, fall back to memory rather than blocking shoppers.
    return null;
  }
}

function hitMemory(key: string, windowSec: number): { count: number; ttl: number } {
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    if (memory.size > 10000) {
      memory.forEach((v, k) => {
        if (v.resetAt <= now) memory.delete(k);
      });
      if (memory.size > 10000) memory.clear();
    }
    memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { count: 1, ttl: windowSec };
  }
  entry.count += 1;
  return { count: entry.count, ttl: Math.ceil((entry.resetAt - now) / 1000) };
}

/**
 * Counts one request for `bucket` from this caller. Returns a 429 response when
 * the caller is over the limit, otherwise null.
 */
export async function rateLimit(
  req: Request,
  bucket: string,
  { limit, windowSec, message }: Options,
  identity: string = clientIp(req)
): Promise<NextResponse | null> {
  const key = `rl:${bucket}:${identity}`;
  const hit = (await hitUpstash(key, windowSec)) ?? hitMemory(key, windowSec);
  if (hit.count <= limit) return null;
  return NextResponse.json(
    { error: message ?? 'Too many requests. Please wait a few minutes and try again.' },
    { status: 429, headers: { 'Retry-After': String(hit.ttl) } }
  );
}
