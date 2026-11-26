import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import { getSettings, sumStock } from '@/lib/data';
import { escapeRegex, formatPrice, serialize } from '@/lib/utils';
import Product from '@/models/Product';
import Category from '@/models/Category';
import { ProductRowActions } from '@/components/admin/ProductRowActions';

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const PAGE_SIZE = 20;

export default async function AdminProductsPage({ searchParams }: { searchParams: SP }) {
  const q = one(searchParams.q);
  const category = one(searchParams.category);
  const page = Math.max(1, Number(one(searchParams.page)) || 1);

  await connectDB();
  const filter: Record<string, unknown> = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { sku: rx }, { 'variants.sku': rx }];
  }
  if (category && /^[a-f\d]{24}$/i.test(category)) filter.category = category;

  const [settings, categories, docs, total] = await Promise.all([
    getSettings(),
    Category.find().sort({ name: 1 }).lean(),
    Product.find(filter)
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Product.countDocuments(filter),
  ]);
  const products = serialize<any[]>(docs);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set('q', q);
    if (category) sp.set('category', category);
    if (p > 1) sp.set('page', String(p));
    return `/admin/products?${sp.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-semibold">Produits</h1>
          <p className="text-sm text-ink-muted">{total} produit{total > 1 ? 's' : ''}</p>
        </div>
        <Link href="/admin/products/new" className="btn-gold">
          <Plus className="h-4 w-4" /> Nouveau produit
        </Link>
      </div>

      <form method="get" className="card grid gap-3 p-4 sm:grid-cols-[2fr_1fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input name="q" defaultValue={q} placeholder="Nom ou SKU…" className="input !ps-10" />
        </div>
        <select name="category" defaultValue={category} className="input">
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={String(c._id)} value={String(c._id)}>
              {c.name}
            </option>
          ))}
        </select>
        <button className="btn-primary">Filtrer</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="border-b border-cream-200 bg-cream-100 text-[11px] uppercase tracking-wider text-ink-muted">
            <tr>
              {['Produit', 'Catégorie', 'Prix', 'Stock', 'Statut', ''].map((h) => (
                <th key={h} className="px-4 py-3 text-start font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-ink-muted">
                  Aucun produit. <Link href="/admin/products/new" className="underline">Ajoutez votre premier produit</Link>.
                </td>
              </tr>
            )}
            {products.map((p) => {
              const stock = sumStock(p.variants ?? []);
              const main = p.images?.find((i: any) => i.isMain) ?? p.images?.[0];
              return (
                <tr key={p._id} className="hover:bg-cream-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-16 w-12 shrink-0 overflow-hidden bg-cream-100">
                        {main && <img src={main.url} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/products/${p._id}`} className="block truncate font-medium hover:text-gold-dark">
                          {p.name}
                        </Link>
                        <p className="font-mono text-xs text-ink-muted">{p.sku}</p>
                        <div className="mt-1 flex gap-1">
                          {p.isFeatured && <span className="badge bg-gold/20 text-gold-dark">Vedette</span>}
                          {p.isNewArrival && <span className="badge bg-ink text-gold-light">Nouveau</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">{p.category?.name ?? <span className="text-ink-muted">—</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {p.promotionalPrice ? (
                      <>
                        <span className="font-medium text-sale">{formatPrice(p.promotionalPrice, 'fr', settings.currency)}</span>
                        <span className="block text-xs text-ink-muted line-through">{formatPrice(p.price, 'fr', settings.currency)}</span>
                      </>
                    ) : (
                      <span className="font-medium">{formatPrice(p.price, 'fr', settings.currency)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        stock === 0
                          ? 'badge bg-red-100 text-red-800'
                          : stock <= settings.lowStockThreshold
                            ? 'badge bg-amber-100 text-amber-800'
                            : 'badge bg-emerald-100 text-emerald-800'
                      }
                    >
                      {stock}
                    </span>
                    <span className="ms-2 text-xs text-ink-muted">{p.variants?.length ?? 0} var.</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={p.isActive ? 'badge bg-emerald-100 text-emerald-800' : 'badge bg-cream-200 text-ink-muted'}>
                      {p.isActive ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <ProductRowActions id={String(p._id)} name={p.name} isActive={p.isActive} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-muted">
            Page {page} / {pages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={pageHref(page - 1)} className="btn-outline btn-sm">
                Précédent
              </Link>
            )}
            {page < pages && (
              <Link href={pageHref(page + 1)} className="btn-outline btn-sm">
                Suivant
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
