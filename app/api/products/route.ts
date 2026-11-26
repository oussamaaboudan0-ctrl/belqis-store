import { NextResponse } from 'next/server';
import { isLocale } from '@/lib/dictionaries';
import { queryProducts, ProductSort, ProductFlag } from '@/lib/data';

export const dynamic = 'force-dynamic';

const num = (v: string | null) => {
  if (v == null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const lang = sp.get('lang');
  try {
    const result = await queryProducts(
      {
        q: sp.get('q') ?? undefined,
        category: sp.get('category') ?? undefined,
        color: sp.get('color') ?? undefined,
        minPrice: num(sp.get('minPrice')),
        maxPrice: num(sp.get('maxPrice')),
        sort: (sp.get('sort') as ProductSort) ?? undefined,
        flag: (sp.get('flag') as ProductFlag) ?? undefined,
        page: num(sp.get('page')),
        limit: num(sp.get('limit')) ?? 12,
      },
      isLocale(lang) ? lang : 'fr',
    );
    // Internal sales data and stock levels are not part of the public API.
    const products = result.products.map(({ soldCount: _sold, variants, ...p }) => ({
      ...p,
      variants: variants.map(({ stock, ...v }) => ({ ...v, inStock: stock > 0 })),
    }));
    return NextResponse.json({ ...result, products });
  } catch (err) {
    console.error('[api/products]', err);
    return NextResponse.json({ error: 'Service indisponible.' }, { status: 503 });
  }
}
