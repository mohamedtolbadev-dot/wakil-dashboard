import { prisma } from '@/lib/prisma';
import { normalizePhone } from '@/lib/phone';
import { httpError, ok, route } from '@/lib/http';

export const POST = route(
  async ({ request }) => {
    const { phone, reason } = await request.json().catch(() => ({}));
    const normalized = normalizePhone(phone);
    if (!normalized) throw httpError(400, 'رقم الهاتف غير صالح');

    await prisma.blacklist.upsert({
      where: { phone: normalized },
      update: { reason: reason || null },
      create: { phone: normalized, reason: reason || null },
    });
    return ok();
  },
  { role: 'ADMIN' }
);

export const DELETE = route(
  async ({ request }) => {
    const { id } = await request.json().catch(() => ({}));
    await prisma.blacklist.delete({ where: { id } });
    return ok();
  },
  { role: 'ADMIN' }
);
