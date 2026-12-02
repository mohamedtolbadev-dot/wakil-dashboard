import { prisma } from '@/lib/prisma';
import BlacklistManager from '@/components/BlacklistManager';
import { PageHeader } from '@/components/ui';

export const metadata = { title: 'القائمة السوداء — وكيل' };

export default async function BlacklistPage() {
  const items = await prisma.blacklist.findMany({ orderBy: { createdAt: 'desc' } });
  const plain = items.map((i) => ({ id: i.id, phone: i.phone, reason: i.reason, createdAt: i.createdAt.toISOString() }));

  return (
    <>
      <PageHeader title="القائمة السوداء" subtitle="أرقام مشتركة بين كل الكليانات" />
      <BlacklistManager items={plain} />
    </>
  );
}
