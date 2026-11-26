'use server';

import { AuthError } from 'next-auth';
import { signIn, signOut } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { loginSchema } from '@/lib/validators';
import Admin from '@/models/Admin';

export async function loginAction(values: { email: string; password: string }): Promise<{ error: string }> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) return { error: 'E-mail ou mot de passe invalide.' };

  try {
    await signIn('credentials', {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: '/admin/dashboard',
    });
  } catch (err) {
    // A successful sign-in throws a redirect, which must propagate.
    if (!(err instanceof AuthError)) throw err;
    try {
      await connectDB();
      const admin = await Admin.findOne({ email: parsed.data.email.toLowerCase() }).select('lockUntil');
      if (admin?.lockUntil && admin.lockUntil > new Date()) {
        return { error: 'Trop de tentatives. Compte verrouillé pendant 15 minutes.' };
      }
    } catch {
      return { error: 'Service indisponible. Veuillez réessayer.' };
    }
    return { error: 'E-mail ou mot de passe incorrect.' };
  }
  return { error: 'Connexion impossible.' };
}

export async function logoutAction() {
  await signOut({ redirectTo: '/admin/login' });
}
