import type { Metadata } from 'next';
import { requireAdminPage } from '@/lib/auth';
import { getSettings } from '@/lib/data';
import { connectDB } from '@/lib/mongodb';
import Review from '@/models/Review';
import { AdminShell } from '@/components/admin/AdminShell';

export const metadata: Metadata = { title: 'Administration', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage();
  const settings = await getSettings();
  const pendingReviews = await connectDB()
    .then(() => Review.countDocuments({ isApproved: false }))
    .catch(() => 0);
  return (
    <AdminShell email={session.user?.email ?? ''} brandName={settings.brandName} pendingReviews={pendingReviews}>
      {children}
    </AdminShell>
  );
}
