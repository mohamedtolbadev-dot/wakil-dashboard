import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getMerchantStats } from '@/services/stats';
import ClientControls from '@/components/ClientControls';
import { Badge, Empty, PageHeader, StatStrip } from '@/components/ui';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'إدارة كليان — وكيل' };

export default async function ClientDetail({ params }) {
  const merchant = await prisma.merchant.findUnique({ where: { id: params.id }, include: { users: { select: { email: true } } } });
  if (!merchant) notFound();

  const [stats, logs] = await Promise.all([
    getMerchantStats(merchant.id),
    prisma.activityLog.findMany({ where: { merchantId: merchant.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
  ]);

  return (
    <>
      <PageHeader
        title={merchant.name}
        subtitle={merchant.users.map((u) => u.email).join(' · ')}
        actions={<Link href="/admin/clients" className="btn btn-outline btn-sm">كل الكليانات</Link>}
      />

      <StatStrip
        items={[
          { label: 'طلبيات اليوم', value: stats.today.total },
          { label: 'مؤكدة اليوم', value: stats.today.confirmed },
          { label: 'نسبة التأكيد (7 أيام)', value: stats.rate == null ? '—' : `${stats.rate}%` },
          { label: 'تحتاج تدخل', value: stats.needsHuman },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <ClientControls merchant={{ id: merchant.id, status: merchant.status, wakilEnabled: merchant.wakilEnabled, plan: merchant.plan }} />

        <section className="panel">
          <h2 className="border-b border-ink-line px-5 py-4 font-bold">آخر الأحداث</h2>
          {logs.length === 0 ? (
            <Empty>لا توجد أحداث.</Empty>
          ) : (
            <ul>
              {logs.map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-3 border-b border-ink-line px-5 py-3 text-sm">
                  <span className="flex items-center gap-2">
                    <Badge tone={log.level === 'error' ? 'rose' : log.level === 'warn' ? 'amber' : 'slate'}>{log.level}</Badge>
                    <span dir="ltr">{log.action}</span>
                  </span>
                  <span className="text-xs text-ink-soft" suppressHydrationWarning>{formatDateTime(log.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
