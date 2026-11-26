import NextAuth from 'next-auth';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { authConfig } from '@/lib/auth.config';

const LOCALE_HEADER = 'x-belqis-locale';

/** Admin area: protected by the `authorized` callback in auth.config (French only). */
const adminMiddleware = NextAuth(authConfig).auth((req) => {
  const headers = new Headers(req.headers);
  headers.set(LOCALE_HEADER, 'fr');
  return NextResponse.next({ request: { headers } });
});

/**
 * Language URLs: French lives at /…, Arabic at /ar/… (internally rewritten to the same routes).
 * The locale header is always overwritten here so a client can never choose the language of a URL.
 */
export default function middleware(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return adminMiddleware(req, event);
  }

  const headers = new Headers(req.headers);

  if (pathname === '/ar' || pathname.startsWith('/ar/')) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.slice(3) || '/';

    // Admin and API have no Arabic versions.
    if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api')) return NextResponse.redirect(url);

    headers.set(LOCALE_HEADER, 'ar');
    return NextResponse.rewrite(url, { request: { headers } });
  }

  headers.set(LOCALE_HEADER, 'fr');
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Everything except API routes, Next internals and files with an extension (sitemap.xml, robots.txt, images…).
  matcher: ['/((?!api|_next/static|_next/image|.*\\..*).*)'],
};
