// POST: exchange a Google credential (or, in development only, an email) for a backend JWT
//       and store it in an httpOnly cookie. DELETE: sign out.
import { NextResponse, type NextRequest } from 'next/server';
import { ApiError, SESSION_COOKIE, auth } from '@/lib/api';

export const dynamic = 'force-dynamic';

const isDev = process.env.NODE_ENV !== 'production';
const googleConfigured = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Seconds until the JWT's exp claim, so the cookie never outlives the token. */
function maxAgeFor(token: string): number {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    if (typeof payload.exp === 'number') {
      return Math.max(60, Math.floor(payload.exp - Date.now() / 1000));
    }
  } catch {
    /* not a decodable JWT: fall through */
  }
  return 60 * 60 * 24 * 7;
}

export async function POST(req: NextRequest) {
  let body: { credential?: unknown; email?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, 'BAD_REQUEST', 'Invalid JSON body.');
  }

  try {
    let result;
    if (typeof body.credential === 'string' && body.credential) {
      result = await auth.google(body.credential);
    } else if (typeof body.email === 'string' && body.email) {
      if (!isDev || googleConfigured) {
        return fail(403, 'FORBIDDEN', 'Email sign-in is only available in development without Google configured.');
      }
      result = await auth.devLogin(body.email.trim().toLowerCase());
    } else {
      return fail(400, 'BAD_REQUEST', 'Missing credential.');
    }

    const { token, user } = result.data;
    if (!token) return fail(502, 'BAD_GATEWAY', 'The API did not return a token.');

    const res = NextResponse.json({ data: { user } });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: maxAgeFor(token),
    });
    return res;
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.unreachable) return fail(503, e.code, 'The API is unreachable. Is the backend running?');
      return fail(e.status, e.code, e.message);
    }
    return fail(500, 'INTERNAL', 'Sign-in failed.');
  }
}

export async function DELETE() {
  const res = NextResponse.json({ data: { ok: true } });
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
