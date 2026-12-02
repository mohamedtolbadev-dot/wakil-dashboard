import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireMerchant } from '@/lib/auth';
import { ORDER_STATUS } from '@/lib/constants';
import { formatDateTime, formatPrice } from '@/lib/format';
import { Empty, PageHeader, StatusBadge } from '@/components/ui';

export const metadata = { title: 'الطلبيات — وكيل' };

const PAGE_SIZE = 25;

export default async function OrdersPage({ searchParams }) {
  const { merchant } = await requireMerchant();

  const status = ORDER_STATUS[searchParams.status] ? searchParams.status : null;
  const q = (searchParams.q || '').trim();
  const page = Math.max(1, Number.parseInt(searchParams.page, 10) || 1);

  const where = {
    merchantId: merchant.id,
    ...(status && { status }),
    ...(q && {
      OR: [{ customerName: { contains: q } }, { phone: { contains: q } }, { product: { contains: q } }],
    }),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { conversation: { select: { id: true } } },
    }),
    prisma.order.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (overrides) => {
    const params = new URLSearchParams({ ...(status && { status }), ...(q && { q }), ...overrides });
    return `/dashboard/orders?${params}`;
  };

  return (
    <>
      <PageHeader title="الطلبيات" subtitle={`${total} طلبية`} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={href({ status: '', page: '' })} className={`btn btn-sm ${!status ? 'btn-primary' : 'btn-outline'}`}>الكل</Link>
        {Object.entries(ORDER_STATUS).map(([key, meta]) => (
          <Link key={key} href={href({ status: key, page: '' })} className={`btn btn-sm ${status === key ? 'btn-primary' : 'btn-outline'}`}>
            {meta.label}
          </Link>
        ))}
        <form className="ms-auto flex gap-2" action="/dashboard/orders">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} className="input w-56" placeholder="بحث بالاسم أو الهاتف..." />
          <button className="btn btn-outline btn-sm">بحث</button>
        </form>
      </div>

      <div className="panel overflow-x-auto">
        {orders.length === 0 ? (
          <Empty>ما كاين حتى طلبية بهاد الفلتر.</Empty>
        ) : (
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                {['الزبون', 'الهاتف', 'المدينة', 'المنتج', 'الثمن', 'الحالة', 'التاريخ', ''].map((h) => (
                  <th key={h} className="table-head">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50">
                  <td className="table-cell font-semibold">{order.customerName}</td>
                  <td className="table-cell" dir="ltr">{order.phone}</td>
                  <td className="table-cell">{order.city || '—'}</td>
                  <td className="table-cell">{order.product}</td>
                  <td className="table-cell">{formatPrice(order.price)}</td>
                  <td className="table-cell"><StatusBadge status={order.status} /></td>
                  <td className="table-cell text-xs text-ink-soft" suppressHydrationWarning>{formatDateTime(order.createdAt)}</td>
                  <td className="table-cell text-end">
                    {order.conversation && (
                      <Link href={`/dashboard/conversations/${order.conversation.id}`} className="text-sm font-semibold text-brand hover:underline">المحادثة</Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href({ page: page - 1 })} className="btn btn-outline btn-sm">السابق</Link> : <span />}
          <span className="text-ink-soft">{page} / {pages}</span>
          {page < pages ? <Link href={href({ page: page + 1 })} className="btn btn-outline btn-sm">التالي</Link> : <span />}
        </div>
      )}
    </>
  );
}
