import { NextResponse } from 'next/server';
import { getLocale } from '@/lib/i18n';
import { getCategories } from '@/lib/data';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ categories: await getCategories(getLocale(), true) });
  } catch (err) {
    console.error('[api/categories]', err);
    return NextResponse.json({ error: 'Service indisponible.' }, { status: 503 });
  }
}
