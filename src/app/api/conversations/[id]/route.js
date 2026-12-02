import { httpError, ok, route } from '@/lib/http';
import { applyAction, getConversationDetail } from '@/services/conversations';

export const dynamic = 'force-dynamic';

export const GET = route(
  async ({ merchantId, params }) => {
    const detail = await getConversationDetail(merchantId, params.id);
    if (!detail) throw httpError(404, 'المحادثة غير موجودة');
    return ok({ conversation: detail });
  },
  { merchant: true }
);

/** Body: { action: 'pause' | 'resume' | 'send' | 'confirm' | 'cancel', body?: string } */
export const POST = route(
  async ({ request, merchantId, params, session }) => {
    const payload = await request.json().catch(() => ({}));
    const actor = session.viewAs ? 'admin' : 'merchant';
    return ok({ conversation: await applyAction(merchantId, params.id, payload, actor) });
  },
  { merchant: true }
);
