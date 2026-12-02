import { prisma } from '@/lib/prisma';
import { ok, route } from '@/lib/http';
import { logActivity } from '@/services/logs';

const PLANS = ['pilot', 'starter', 'pro'];

/** Update status / Wakil kill switch / plan. */
export const PATCH = route(
  async ({ request, params, session }) => {
    const body = await request.json().catch(() => ({}));
    const data = {};
    if (['ACTIVE', 'SUSPENDED'].includes(body.status)) data.status = body.status;
    if (typeof body.wakilEnabled === 'boolean') data.wakilEnabled = body.wakilEnabled;
    if (PLANS.includes(body.plan)) data.plan = body.plan;

    await prisma.merchant.update({ where: { id: params.id }, data });
    await logActivity({ action: 'admin.client_updated', actor: session.uid, merchantId: params.id, meta: data });
    return ok();
  },
  { role: 'ADMIN' }
);
