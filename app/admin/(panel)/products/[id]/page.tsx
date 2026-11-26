import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isValidObjectId } from 'mongoose';
import { ArrowLeft } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import { serialize } from '@/lib/utils';
import Category from '@/models/Category';
import Product from '@/models/Product';
import { ProductForm } from '@/components/admin/ProductForm';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  if (!isValidObjectId(params.id)) notFound();
  await connectDB();
  const [doc, cats] = await Promise.all([Product.findById(params.id).lean(), Category.find().sort({ name: 1 }).lean()]);
  if (!doc) notFound();

  const p = serialize<any>(doc);
  const categories = serialize<{ _id: string; name: string }[]>(cats);

  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Retour aux produits
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-4xl font-semibold">{p.name}</h1>
        {p.isActive && (
          <a href={`/product/${p.slug}`} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">
            Voir sur le site
          </a>
        )}
      </div>
      <ProductForm
        productId={params.id}
        categories={categories.map((c) => ({ id: c._id, name: c.name }))}
        defaultValues={{
          name: p.name,
          slug: p.slug,
          description: p.description ?? '',
          nameAr: p.translations?.ar?.name ?? '',
          descriptionAr: p.translations?.ar?.description ?? '',
          price: p.price,
          promotionalPrice: p.promotionalPrice ?? undefined,
          category: p.category ?? '',
          sku: p.sku ?? '',
          isFeatured: Boolean(p.isFeatured),
          isNewArrival: Boolean(p.isNewArrival),
          isActive: Boolean(p.isActive),
          images: (p.images ?? []).map((i: any) => ({ url: i.url, publicId: i.publicId ?? '', isMain: Boolean(i.isMain) })),
          variants: (p.variants ?? []).map((v: any) => ({
            size: v.size,
            color: v.color,
            colorHex: v.colorHex ?? '#000000',
            stock: v.stock,
            sku: v.sku ?? '',
          })),
        }}
      />
    </div>
  );
}
