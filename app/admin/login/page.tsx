import type { Metadata } from 'next';
import { LoginForm } from '@/components/admin/LoginForm';

export const metadata: Metadata = { title: 'Connexion — Administration', robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4 py-12">
      <div className="w-full max-w-md bg-white p-8 sm:p-10">
        <div className="mb-8 text-center">
          <p className="font-serif text-3xl font-bold tracking-[0.28em]">BELQIS</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.4em] text-gold-dark">Administration</p>
          <div className="gold-rule" />
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
