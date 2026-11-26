import { connectDB } from '@/lib/mongodb';
import { serialize } from '@/lib/utils';
import Category from '@/models/Category';
import Product from '@/models/Product';
import { CategoryManager, AdminCategory } from '@/components/admin/CategoryManager';

export default async function AdminCategoriesPage() {
  await connectDB();
  const [docs, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate<{ _id: unknown; n: number }>([
      { $match: { category: { $ne: null } } },
      { $group: { _id: '$category', n: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.n]));
  const categories: AdminCategory[] = serialize<any[]>(docs).map((c) => ({
    id: c._id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? '',
    nameAr: c.translations?.ar?.name ?? '',
    descriptionAr: c.translations?.ar?.description ?? '',
    image: c.image ?? { url: '', publicId: '' },
    sortOrder: c.sortOrder ?? 0,
    productCount: countMap.get(c._id) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-semibold">Catégories</h1>
        <p className="text-sm text-ink-muted">Organisez votre catalogue par univers.</p>
      </div>
      <CategoryManager categories={categories} />
    </div>
  );
}
