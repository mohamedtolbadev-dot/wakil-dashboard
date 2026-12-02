import { SETTINGS, setSetting } from '@/lib/settings';
import { httpError, ok, route } from '@/lib/http';
import { logActivity } from '@/services/logs';

const EDITABLE = ['twilio.accountSid', 'twilio.authToken', 'twilio.whatsappFrom', 'twilio.contentSid', 'openai.apiKey', 'openai.model', 'google.serviceAccount'];

/**
 * Save integration settings. Secrets are only updated when a new value is sent
 * (empty = keep the current one). Non-secret fields are saved as sent.
 */
export const PUT = route(
  async ({ request, session }) => {
    const body = await request.json().catch(() => ({}));

    const google = String(body['google.serviceAccount'] || '').trim();
    if (google) {
      try {
        const parsed = JSON.parse(google);
        if (!parsed.client_email || !parsed.private_key) throw new Error();
      } catch {
        throw httpError(400, 'Google Service Account JSON غير صالح (يجب أن يحتوي client_email و private_key)');
      }
    }

    for (const key of EDITABLE) {
      if (!(key in body)) continue;
      const value = String(body[key] ?? '').trim();
      if (SETTINGS[key].secret && !value) continue;
      await setSetting(key, value);
    }

    await logActivity({ action: 'admin.integrations_saved', actor: session.uid });
    return ok();
  },
  { role: 'ADMIN' }
);
