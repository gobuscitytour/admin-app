// Next.js 16 "proxy" (formerly middleware.ts): gate every page behind the session cookie.
import { NextResponse, type NextRequest } from 'next/server';

const COOKIE = process.env.SESSION_COOKIE_NAME || 'gb_admin_token';

export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const hasSession = Boolean(req.cookies.get(COOKIE)?.value);

  if (pathname === '/login') {
    // lib/api.ts sends a 401 here: drop the stale cookie.
    if (searchParams.get('expired') === '1') {
      const res = NextResponse.next();
      if (hasSession) res.cookies.delete(COOKIE);
      return res;
    }
    if (hasSession) return NextResponse.redirect(new URL('/', req.url));
    return NextResponse.next();
  }

  if (!hasSession) {
    const url = new URL('/login', req.url);
    if (pathname !== '/') url.searchParams.set('next', pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything except the session route handler, Next internals and files with an extension.
  matcher: ['/((?!api/session|_next/static|_next/image|favicon\\.ico|robots\\.txt|.*\\.[\\w]+$).*)'],
};
