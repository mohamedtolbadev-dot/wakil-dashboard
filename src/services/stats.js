import { prisma } from '@/lib/prisma';
import { TIMEZONE } from '@/lib/format';

const dayKey = (date) => date.toLocaleDateString('en-CA', { timeZone: TIMEZONE });
const dayLabel = (date) => date.toLocaleDateString('ar-MA', { timeZone: TIMEZONE, weekday: 'short' });

export async function getMerchantStats(merchantId) {
  const now = new Date();
  const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [recent, needsHuman] = await Promise.all([
    prisma.order.findMany({ where: { merchantId, createdAt: { gte: since } }, select: { status: true, createdAt: true } }),
    prisma.conversation.count({ where: { merchantId, mode: 'NEEDS_HUMAN' } }),
  ]);

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getTime() - (6 - i) * 24 * 60 * 60 * 1000);
    return { key: dayKey(date), label: dayLabel(date), total: 0, confirmed: 0 };
  });
  const byKey = Object.fromEntries(days.map((d) => [d.key, d]));
  const todayKey = dayKey(now);
  const today = { total: 0, confirmed: 0, canceled: 0, pending: 0 };

  for (const order of recent) {
    const key = dayKey(order.createdAt);
    if (byKey[key]) {
      byKey[key].total++;
      if (order.status === 'CONFIRMED') byKey[key].confirmed++;
    }
    if (key === todayKey) {
      today.total++;
      if (order.status === 'CONFIRMED') today.confirmed++;
      if (order.status === 'CANCELED') today.canceled++;
      if (order.status === 'PENDING' || order.status === 'NEW') today.pending++;
    }
  }

  const confirmed = recent.filter((o) => o.status === 'CONFIRMED').length;
  const canceled = recent.filter((o) => o.status === 'CANCELED').length;
  const rate = confirmed + canceled > 0 ? Math.round((confirmed / (confirmed + canceled)) * 100) : null;

  return { today, days, needsHuman, rate };
}

export async function getAdminStats() {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [merchants, activeMerchants, orders24h, ordersTotal, needsHuman, messages24h] = await Promise.all([
    prisma.merchant.count(),
    prisma.merchant.count({ where: { status: 'ACTIVE' } }),
    prisma.order.count({ where: { createdAt: { gte: dayAgo } } }),
    prisma.order.count(),
    prisma.conversation.count({ where: { mode: 'NEEDS_HUMAN' } }),
    prisma.message.count({ where: { createdAt: { gte: dayAgo }, role: { in: ['AI', 'MERCHANT'] } } }),
  ]);
  return { merchants, activeMerchants, orders24h, ordersTotal, needsHuman, messages24h };
}
