import { prisma } from '@/lib/prisma';
import { writeSession } from '@/lib/auth';
import { httpError, ok, route } from '@/lib/http';
import { logActivity } from '@/services/logs';

/** Admin "view as merchant" (support). */
export const POST = route(
  async ({ request, session }) => {
    const { merchantId } = await request.json().catch(() => ({}));
    const merchant = merchantId && (await prisma.merchant.findUnique({ where: { id: merchantId } }));
    if (!merchant) throw httpError(404, 'التاجر غير موجود');

    await writeSession({ uid: session.uid, role: session.role, merchantId: session.merchantId, viewAs: merchant.id });
    await logActivity({ action: 'admin.view_as', actor: session.uid, merchantId: merchant.id });
    return ok();
  },
  { role: 'ADMIN' }
);

export const DELETE = route(
  async ({ session }) => {
    await writeSession({ uid: session.uid, role: session.role, merchantId: session.merchantId });
    return ok();
  },
  { role: 'ADMIN' }
);
