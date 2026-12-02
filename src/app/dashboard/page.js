import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireMerchant } from '@/lib/auth';
import { getMerchantStats } from '@/services/stats';
import { Empty, Notice, PageHeader, StatStrip, StatusBadge } from '@/components/ui';
import SyncButton from '@/components/SyncButton';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'نظرة عامة — وكيل' };

export default async function DashboardHome() {
  const { merchant } = await requireMerchant();
  const [stats, attention] = await Promise.all([
    getMerchantStats(merchant.id),
    prisma.conversation.findMany({
      where: { merchantId: merchant.id, mode: 'NEEDS_HUMAN' },
      include: { order: true },
      orderBy: { lastMessageAt: 'desc' },
      take: 5,
    }),
  ]);

  const max = Math.max(1, ...stats.days.map((d) => d.total));

  return (
    <>
      <PageHeader title="نظرة عامة" subtitle="آخر 7 أيام" actions={merchant.sheetId ? <SyncButton /> : null} />

      {!merchant.sheetId && (
        <div className="mb-6">
          <Notice tone="amber">
            ما ربطتيش Google Sheet بعد. <Link href="/dashboard/settings" className="font-bold underline">ربطه من الإعدادات</Link> باش تبدا الطلبيات تدخل.
          </Notice>
        </div>
      )}

      <StatStrip
        items={[
          { label: 'طلبيات اليوم', value: stats.today.total },
          { label: 'مؤكدة اليوم', value: stats.today.confirmed },
          { label: 'نسبة التأكيد', value: stats.rate == null ? '—' : `${stats.rate}%`, hint: 'مؤكد ÷ (مؤكد + ملغي)' },
          { label: 'تحتاج تدخلك', value: stats.needsHuman },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="panel p-5 lg:col-span-3">
          <h2 className="mb-4 font-bold">الطلبيات حسب اليوم</h2>
          <div className="flex h-44 items-end gap-3">
            {stats.days.map((day) => (
              <div key={day.key} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end">
                  <div className="relative w-full rounded-t bg-slate-200" style={{ height: `${(day.total / max) * 100}%`, minHeight: day.total ? 4 : 0 }}>
                    <div className="absolute inset-x-0 bottom-0 rounded-t bg-brand" style={{ height: day.total ? `${(day.confirmed / day.total) * 100}%` : 0 }} />
                  </div>
                </div>
                <span className="text-xs text-ink-soft">{day.label}</span>
                <span className="text-xs font-bold">{day.total}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-soft">الأخضر = المؤكدة، الرمادي = الباقي.</p>
        </section>

        <section className="panel lg:col-span-2">
          <h2 className="border-b border-ink-line px-5 py-4 font-bold">تحتاج تدخلك</h2>
          {attention.length === 0 ? (
            <Empty>ما كاين والو دابا. Wakil كيتكلف بالباقي.</Empty>
          ) : (
            <ul>
              {attention.map((c) => (
                <li key={c.id}>
                  <Link href={`/dashboard/conversations/${c.id}`} className="flex items-center justify-between gap-3 border-b border-ink-line px-5 py-3 hover:bg-slate-50">
                    <span>
                      <span className="block text-sm font-bold">{c.order.customerName}</span>
                      <span className="text-xs text-ink-soft" suppressHydrationWarning>{formatDateTime(c.lastMessageAt)}</span>
                    </span>
                    <StatusBadge status={c.order.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
