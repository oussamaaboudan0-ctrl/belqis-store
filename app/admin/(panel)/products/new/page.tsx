import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import { serialize } from '@/lib/utils';
import Category from '@/models/Category';
import { ProductForm } from '@/components/admin/ProductForm';

export default async function NewProductPage() {
  await connectDB();
  const categories = serialize<{ _id: string; name: string }[]>(await Category.find().sort({ name: 1 }).lean());
  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Retour aux produits
      </Link>
      <h1 className="font-serif text-4xl font-semibold">Nouveau produit</h1>
      <ProductForm categories={categories.map((c) => ({ id: c._id, name: c.name }))} />
    </div>
  );
}
