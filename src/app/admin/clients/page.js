import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import CreateClientForm from '@/components/CreateClientForm';
import { Badge, Empty, PageHeader } from '@/components/ui';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'الكليانات — وكيل' };

export default async function ClientsPage() {
  const merchants = await prisma.merchant.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { orders: true } }, users: { select: { email: true }, take: 1 } },
  });

  return (
    <>
      <PageHeader title="الكليانات" subtitle={`${merchants.length} كليان`} />
      <CreateClientForm />

      <div className="panel overflow-x-auto">
        {merchants.length === 0 ? (
          <Empty>ما كاين حتى كليان. زيد الأول من الفورم الفوق.</Empty>
        ) : (
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                {['المتجر', 'البريد', 'الخطة', 'الحالة', 'Wakil', 'الطلبيات', 'تاريخ الإنشاء', ''].map((h) => (
                  <th key={h} className="table-head">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {merchants.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="table-cell font-semibold">{m.name}</td>
                  <td className="table-cell text-xs" dir="ltr">{m.users[0]?.email || '—'}</td>
                  <td className="table-cell">{m.plan}</td>
                  <td className="table-cell"><Badge tone={m.status === 'ACTIVE' ? 'brand' : 'rose'}>{m.status === 'ACTIVE' ? 'نشط' : 'موقوف'}</Badge></td>
                  <td className="table-cell"><Badge tone={m.wakilEnabled ? 'brand' : 'amber'}>{m.wakilEnabled ? 'مشغل' : 'متوقف'}</Badge></td>
                  <td className="table-cell">{m._count.orders}</td>
                  <td className="table-cell text-xs text-ink-soft" suppressHydrationWarning>{formatDateTime(m.createdAt)}</td>
                  <td className="table-cell text-end">
                    <Link href={`/admin/clients/${m.id}`} className="text-sm font-semibold text-brand hover:underline">إدارة</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
