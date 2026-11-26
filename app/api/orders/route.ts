import { NextResponse } from 'next/server';
import { checkoutSchema } from '@/lib/validators';
import { createOrder, OrderError } from '@/lib/order-service';
import { DatabaseError } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides.', fields: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const result = await createOrder(parsed.data);
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    if (err instanceof OrderError) return NextResponse.json({ error: err.message }, { status: err.status });
    if (err instanceof DatabaseError) {
      console.error('[orders] database unavailable:', err.message);
      return NextResponse.json({ error: 'Service temporairement indisponible.' }, { status: 503 });
    }
    console.error('[orders] unexpected error:', err);
    return NextResponse.json({ error: 'Erreur serveur. Veuillez réessayer.' }, { status: 500 });
  }
}
