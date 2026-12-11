import { NextResponse, type NextRequest } from 'next/server';

/**
 * Defence in depth for the admin area: visitors with no admin session cookie
 * are sent to the admin login before any admin page code is downloaded. The
 * customer session cookie does not count. The real check (valid signature,
 * active AdminUser, role) happens in every /api/admin route; the Edge runtime
 * can't verify the JWT with `jsonwebtoken`, so this only looks for the cookie.
 */
const ADMIN_COOKIE = 'dhigaa_admin_session';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
    return NextResponse.next();
  }
  if (!req.cookies.get(ADMIN_COOKIE)?.value) {
    const url = req.nextUrl.clone();
    url.pathname = '/admin/login';
    url.search = '';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
