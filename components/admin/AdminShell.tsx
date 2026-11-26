'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ExternalLink, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingCart, Star, Tags, X } from 'lucide-react';
import { logoutAction } from '@/actions/auth';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/admin/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Commandes', icon: ShoppingCart },
  { href: '/admin/products', label: 'Produits', icon: Package },
  { href: '/admin/categories', label: 'Catégories', icon: Tags },
  { href: '/admin/reviews', label: 'Avis clients', icon: Star },
  { href: '/admin/settings', label: 'Paramètres', icon: Settings },
];

export function AdminShell({
  email,
  brandName,
  pendingReviews = 0,
  children,
}: {
  email: string;
  brandName: string;
  pendingReviews?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-6">
        <div>
          <p className="font-serif text-xl font-bold tracking-[0.2em]">{brandName.split(' ')[0].toUpperCase()}</p>
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold">Administration</p>
        </div>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Fermer">
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                'flex items-center gap-3 px-4 py-3 text-sm transition',
                active ? 'bg-gold text-ink' : 'text-white/70 hover:bg-white/10 hover:text-white',
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
              {href === '/admin/reviews' && pendingReviews > 0 && (
                <span className="ms-auto rounded-full bg-sale px-2 py-0.5 text-[10px] font-bold text-white">
                  {pendingReviews}
                </span>
              )}
            </Link>
          );
        })}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 px-4 py-3 text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="h-4 w-4" /> Voir le site
        </a>
      </nav>
      <div className="border-t border-white/10 p-4">
        <p className="mb-3 truncate px-2 text-xs text-white/50">{email}</p>
        <form action={logoutAction}>
          <button className="flex w-full items-center gap-3 px-4 py-3 text-sm text-white/70 transition hover:bg-white/10 hover:text-white">
            <LogOut className="h-4 w-4" /> Déconnexion
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream-50">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-72">{sidebar}</aside>
        </div>
      )}
      <div className="lg:ps-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-cream-200 bg-white px-4 lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Menu">
            <Menu className="h-6 w-6" />
          </button>
          <span className="font-serif text-lg font-bold tracking-widest">{brandName.split(' ')[0].toUpperCase()}</span>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
