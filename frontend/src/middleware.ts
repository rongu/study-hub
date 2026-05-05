import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_AUTH = ['/home'];
const PROTECTED_ADMIN = ['/admin'];

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const role = request.cookies.get('user_role')?.value;
  const { pathname } = request.nextUrl;

  if (PROTECTED_ADMIN.some((p) => pathname.startsWith(p))) {
    if (!token || role !== 'admin') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  if (PROTECTED_AUTH.some((p) => pathname.startsWith(p))) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  if ((pathname === '/login' || pathname === '/register') && token) {
    return NextResponse.redirect(
      new URL(role === 'admin' ? '/admin' : '/home', request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/home/:path*', '/admin/:path*', '/login', '/register'],
};
