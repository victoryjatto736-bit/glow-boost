import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Fast gate at the edge: no valid session cookie -> login page.
// Role checks (admin) happen again on the server with a fresh database read.
export async function middleware(req: NextRequest) {
  const token = req.cookies.get('gb_session')?.value;
  const loginUrl = new URL('/login', req.url);
  loginUrl.searchParams.set('next', req.nextUrl.pathname);

  if (!token) return NextResponse.redirect(loginUrl);
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET || ''));
    if (req.nextUrl.pathname.startsWith('/admin') && payload.role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
    return NextResponse.next();
  } catch {
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete('gb_session');
    return res;
  }
}

export const config = { matcher: ['/dashboard/:path*', '/admin/:path*'] };
