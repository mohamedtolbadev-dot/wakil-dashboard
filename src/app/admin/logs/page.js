import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Badge, Empty, PageHeader } from '@/components/ui';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'السجلات — وكيل' };

const LEVELS = ['info', 'warn', 'error'];
const TONE = { info: 'slate', warn: 'amber', error: 'rose' };

export default async function LogsPage({ searchParams }) {
  const level = LEVELS.includes(searchParams.level) ? searchParams.level : null;

  const logs = await prisma.activityLog.findMany({
    where: level ? { level } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const merchantIds = [...new Set(logs.map((l) => l.merchantId).filter(Boolean))];
  const merchants = await prisma.merchant.findMany({ where: { id: { in: merchantIds } }, select: { id: true, name: true } });
  const names = Object.fromEntries(merchants.map((m) => [m.id, m.name]));

  return (
    <>
      <PageHeader title="السجلات" subtitle="آخر 100 حدث" />

      <div className="mb-4 flex gap-2">
        <Link href="/admin/logs" className={`btn btn-sm ${!level ? 'btn-primary' : 'btn-outline'}`}>الكل</Link>
        {LEVELS.map((l) => (
          <Link key={l} href={`/admin/logs?level=${l}`} className={`btn btn-sm ${level === l ? 'btn-primary' : 'btn-outline'}`}>{l}</Link>
        ))}
      </div>

      <div className="panel overflow-x-auto">
        {logs.length === 0 ? (
          <Empty>لا توجد سجلات.</Empty>
        ) : (
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                {['الوقت', 'المستوى', 'الحدث', 'الكليان', 'الفاعل', 'تفاصيل'].map((h) => (
                  <th key={h} className="table-head">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="table-cell text-xs text-ink-soft" suppressHydrationWarning>{formatDateTime(log.createdAt)}</td>
                  <td className="table-cell"><Badge tone={TONE[log.level] || 'slate'}>{log.level}</Badge></td>
                  <td className="table-cell" dir="ltr">{log.action}</td>
                  <td className="table-cell">{names[log.merchantId] || '—'}</td>
                  <td className="table-cell text-xs">{log.actor || '—'}</td>
                  <td className="table-cell max-w-xs truncate text-xs text-ink-soft" dir="ltr" title={log.meta || ''}>{log.meta || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
