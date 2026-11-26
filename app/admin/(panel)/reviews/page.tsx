import Link from 'next/link';
import { connectDB } from '@/lib/mongodb';
import { serialize, cn } from '@/lib/utils';
import Review from '@/models/Review';
import Product from '@/models/Product';
import { AdminReview, ReviewManager } from '@/components/admin/ReviewManager';

const PAGE_SIZE = 30;
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

const TABS = [
  { value: '', label: 'Tous' },
  { value: 'pending', label: 'En attente' },
  { value: 'approved', label: 'Publiés' },
];

export default async function AdminReviewsPage({ searchParams }: { searchParams: SP }) {
  const status = one(searchParams.status);
  const page = Math.max(1, Number(one(searchParams.page)) || 1);

  await connectDB();
  const filter: Record<string, unknown> = {};
  if (status === 'pending') filter.isApproved = false;
  if (status === 'approved') filter.isApproved = true;

  const [docs, total, pending, productDocs] = await Promise.all([
    Review.find(filter)
      .populate('product', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Review.countDocuments(filter),
    Review.countDocuments({ isApproved: false }),
    Product.find().select('name').sort({ name: 1 }).limit(1000).lean(),
  ]);

  const reviews: AdminReview[] = serialize<any[]>(docs).map((r) => ({
    id: r._id,
    name: r.name ?? '',
    rating: r.rating ?? 5,
    comment: r.comment ?? '',
    product: r.product?._id ?? '',
    productName: r.product?.name ?? '',
    screenshot: { url: r.screenshot?.url ?? '', publicId: r.screenshot?.publicId ?? '' },
    source: r.source === 'admin' ? 'admin' : 'customer',
    showOnHome: Boolean(r.showOnHome),
    isApproved: Boolean(r.isApproved),
    createdAt: r.createdAt,
  }));
  const products = serialize<any[]>(productDocs).map((p) => ({ id: p._id as string, name: p.name as string }));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number, s = status) => {
    const sp = new URLSearchParams();
    if (s) sp.set('status', s);
    if (p > 1) sp.set('page', String(p));
    return `/admin/reviews${sp.toString() ? `?${sp}` : ''}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-semibold">Avis clients</h1>
        <p className="text-sm text-ink-muted">
          Les avis laissés par les clients sont publiés après votre validation. Ajoutez aussi vos propres captures d’écran.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={href(1, t.value)}
            className={cn('btn btn-sm', status === t.value ? 'border-ink bg-ink text-white' : 'border-cream-200 bg-white hover:border-ink')}
          >
            {t.label}
            {t.value === 'pending' && pending > 0 && <span className="rounded-full bg-sale px-1.5 text-[10px] text-white">{pending}</span>}
          </Link>
        ))}
      </div>

      <ReviewManager reviews={reviews} products={products} />

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-muted">
            Page {page} / {pages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={href(page - 1)} className="btn-outline btn-sm">
                Précédent
              </Link>
            )}
            {page < pages && (
              <Link href={href(page + 1)} className="btn-outline btn-sm">
                Suivant
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
