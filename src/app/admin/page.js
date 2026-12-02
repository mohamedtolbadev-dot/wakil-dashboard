import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getSetting } from '@/lib/settings';
import { getAdminStats } from '@/services/stats';
import { Badge, Empty, PageHeader, StatStrip } from '@/components/ui';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'لوحة الأدمين — وكيل' };

const LEVEL_TONE = { info: 'slate', warn: 'amber', error: 'rose' };

export default async function AdminHome() {
  const [stats, logs, twilio, twilioToken, openai, google] = await Promise.all([
    getAdminStats(),
    prisma.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
    getSetting('twilio.accountSid'),
    getSetting('twilio.authToken'),
    getSetting('openai.apiKey'),
    getSetting('google.serviceAccount'),
  ]);

  const services = [
    ['Twilio', Boolean(twilio && twilioToken)],
    ['OpenAI', Boolean(openai)],
    ['Google Sheets', Boolean(google)],
  ];

  return (
    <>
      <PageHeader title="نظرة عامة" />

      <StatStrip
        items={[
          { label: 'الكليانات النشطين', value: `${stats.activeMerchants} / ${stats.merchants}` },
          { label: 'طلبيات آخر 24 ساعة', value: stats.orders24h, hint: `${stats.ordersTotal} فالمجموع` },
          { label: 'رسائل مرسلة (24 ساعة)', value: stats.messages24h },
          { label: 'محادثات تحتاج تدخل', value: stats.needsHuman },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="panel p-5 lg:col-span-2">
          <h2 className="mb-4 font-bold">حالة الربط</h2>
          <ul className="space-y-3">
            {services.map(([name, ready]) => (
              <li key={name} className="flex items-center justify-between">
                <span className="text-sm font-medium">{name}</span>
                <Badge tone={ready ? 'brand' : 'amber'}>{ready ? 'مضبوط' : 'غير مضبوط'}</Badge>
              </li>
            ))}
          </ul>
          <Link href="/admin/integrations" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">إعدادات الربط</Link>
        </section>

        <section className="panel lg:col-span-3">
          <div className="flex items-center justify-between border-b border-ink-line px-5 py-4">
            <h2 className="font-bold">آخر الأحداث</h2>
            <Link href="/admin/logs" className="text-sm font-semibold text-brand hover:underline">كل السجلات</Link>
          </div>
          {logs.length === 0 ? (
            <Empty>ما كاين حتى حدث بعد.</Empty>
          ) : (
            <ul>
              {logs.map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-3 border-b border-ink-line px-5 py-3 text-sm">
                  <span className="flex items-center gap-2">
                    <Badge tone={LEVEL_TONE[log.level] || 'slate'}>{log.level}</Badge>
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
