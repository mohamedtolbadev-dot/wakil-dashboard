import { NextResponse } from 'next/server';
import { COOKIE_NAME, verifySession } from '@/lib/session-token';

// Protects /dashboard and /admin. Fine-grained checks (merchant status, etc.) happen in the pages.
export async function middleware(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const session = token ? await verifySession(token) : null;

  if (!session) return NextResponse.redirect(new URL('/login', request.url));
  if (request.nextUrl.pathname.startsWith('/admin') && session.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*', '/admin/:path*'] };
