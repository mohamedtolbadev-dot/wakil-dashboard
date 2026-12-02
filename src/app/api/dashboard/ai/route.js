import { setSetting } from '@/lib/settings';
import { httpError, ok, route } from '@/lib/http';
import { logActivity } from '@/services/logs';

export const PUT = route(
  async ({ request, session }) => {
    const { systemPrompt, maxUnclear } = await request.json().catch(() => ({}));
    const prompt = String(systemPrompt || '').trim();
    if (prompt.length < 20) throw httpError(400, 'الـ prompt قصير جدا');

    const unclear = Number.parseInt(maxUnclear, 10);
    await setSetting('ai.systemPrompt', prompt);
    await setSetting('ai.maxUnclear', String(Number.isNaN(unclear) ? 2 : Math.min(5, Math.max(1, unclear))));

    await logActivity({ action: 'dashboard.ai_saved', actor: session.uid });
    return ok();
  },
  { role: ['MERCHANT', 'USER'] }
);
