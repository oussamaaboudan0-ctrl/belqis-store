import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isCloudinaryConfigured, uploadImage } from '@/lib/cloudinary';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_SIZE = 8 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const FOLDERS = ['products', 'categories', 'branding', 'reviews'];

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: 'Cloudinary n’est pas configuré (variables CLOUDINARY_* manquantes).' },
      { status: 500 },
    );
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  const folder = String(form?.get('folder') ?? 'products');

  if (!(file instanceof File)) return NextResponse.json({ error: 'Aucun fichier reçu.' }, { status: 400 });
  if (!FOLDERS.includes(folder)) return NextResponse.json({ error: 'Dossier invalide.' }, { status: 400 });
  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json({ error: 'Format non supporté (JPG, PNG, WebP ou AVIF).' }, { status: 415 });
  }
  if (file.size > MAX_SIZE) return NextResponse.json({ error: 'Image trop lourde (8 Mo maximum).' }, { status: 413 });

  try {
    const uploaded = await uploadImage(Buffer.from(await file.arrayBuffer()), folder);
    return NextResponse.json(uploaded);
  } catch (err) {
    console.error('[upload]', err);
    return NextResponse.json({ error: 'Échec de l’envoi de l’image.' }, { status: 502 });
  }
}
