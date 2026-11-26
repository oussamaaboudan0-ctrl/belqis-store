import type { MetadataRoute } from 'next';
import { connectDB } from '@/lib/mongodb';
import { languageAlternates, urlFor } from '@/lib/seo';
import Product from '@/models/Product';
import Category from '@/models/Category';

// Regenerated at most once an hour; products/categories come straight from MongoDB.
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/** One entry per language version, each listing all alternates (hreflang). */
function entries(path: string, lastModified?: Date): Entry[] {
  const alternates = { languages: languageAlternates(path) };
  return (['fr', 'ar'] as const).map((locale) => ({
    url: urlFor(locale, path),
    lastModified,
    alternates,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = [...entries('/'), ...entries('/catalogue'), ...entries('/categories')];

  try {
    await connectDB();
    const [products, categories] = await Promise.all([
      Product.find({ isActive: true }).select('slug updatedAt translations.ar.name').sort({ updatedAt: -1 }).lean(),
      Category.find().select('slug updatedAt').lean(),
    ]);

    return [
      ...staticPages,
      ...categories.flatMap((c) => entries(`/catalogue?category=${c.slug}`, c.updatedAt as Date | undefined)),
      ...products.flatMap((p) =>
        p.translations?.ar?.name
          ? entries(`/product/${p.slug}`, p.updatedAt as Date | undefined)
          : // No Arabic content: list only the French URL (no hreflang) so the sitemap matches the page's own signals.
            [{ url: urlFor('fr', `/product/${p.slug}`), lastModified: p.updatedAt as Date | undefined }],
      ),
    ];
  } catch (err) {
    // Database unreachable: still serve the static pages instead of failing the whole sitemap.
    console.error('[sitemap] database error:', err);
    return staticPages;
  }
}
