import { ok, route } from '@/lib/http';
import { listConversations } from '@/services/conversations';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ merchantId }) => ok({ items: await listConversations(merchantId) }), { merchant: true });
