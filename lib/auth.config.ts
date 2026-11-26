import type { NextAuthConfig } from 'next-auth';

/** Edge-safe config (no database / bcrypt imports) shared by the middleware and the full auth setup. */
export const authConfig = {
  pages: { signIn: '/admin/login' },
  trustHost: true,
  session: { strategy: 'jwt', maxAge: 60 * 60 * 8 },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoginPage = nextUrl.pathname === '/admin/login';
      const isLoggedIn = Boolean(auth?.user);
      if (isLoginPage) {
        return isLoggedIn ? Response.redirect(new URL('/admin/dashboard', nextUrl)) : true;
      }
      // Returning a Response is required: with a custom middleware handler, `false` alone would not block the request.
      return isLoggedIn ? true : Response.redirect(new URL('/admin/login', nextUrl));
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? 'admin';
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string; role?: string }).id = token.id as string;
        (session.user as { id?: string; role?: string }).role = token.role as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
