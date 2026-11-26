import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { authConfig } from './auth.config';
import { connectDB } from './mongodb';
import { loginSchema } from './validators';
import Admin from '../models/Admin';

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const DUMMY_HASH = bcrypt.hashSync('belqis-dummy-password', 12);

class AccountLockedError extends CredentialsSignin {
  code = 'locked';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        await connectDB();
        const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+passwordHash');
        if (!admin) {
          // Spend comparable time as a real check to avoid revealing which e-mails exist.
          await bcrypt.compare(password, DUMMY_HASH).catch(() => false);
          return null;
        }
        if (admin.lockUntil && admin.lockUntil > new Date()) throw new AccountLockedError();

        const valid = await bcrypt.compare(password, admin.passwordHash);
        if (!valid) {
          admin.failedAttempts = (admin.failedAttempts ?? 0) + 1;
          if (admin.failedAttempts >= MAX_ATTEMPTS) {
            admin.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
            admin.failedAttempts = 0;
          }
          await admin.save();
          return null;
        }
        if (admin.failedAttempts || admin.lockUntil) {
          admin.failedAttempts = 0;
          admin.lockUntil = undefined;
          await admin.save();
        }
        return { id: String(admin._id), email: admin.email, name: admin.name, role: admin.role };
      },
    }),
  ],
});

/** For server components / pages: redirects to the login page when there is no admin session. */
export async function requireAdminPage() {
  const session = await auth();
  if (!session?.user) redirect('/admin/login');
  return session;
}

/** For server actions / route handlers: throws when there is no admin session. */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error('UNAUTHORIZED');
  return session;
}

export async function isAdmin() {
  const session = await auth();
  return Boolean(session?.user);
}
