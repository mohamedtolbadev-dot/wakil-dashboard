import { MERCHANT_SETTINGS, setMerchantSetting } from '@/lib/settings';
import { httpError, ok, route } from '@/lib/http';
import { logActivity } from '@/services/logs';

const EDITABLE = ['twilio.accountSid', 'twilio.authToken', 'twilio.whatsappFrom', 'twilio.contentSid', 'openai.apiKey', 'openai.model', 'google.serviceAccount'];

export const PUT = route(
  async ({ request, session, merchantId }) => {
    const body = await request.json().catch(() => ({}));
    const google = String(body['google.serviceAccount'] || '').trim();
    if (google) {
      try {
        const parsed = JSON.parse(google);
        if (!parsed.client_email || !parsed.private_key) throw new Error();
      } catch {
        throw httpError(400, 'Google Service Account JSON غير صالح');
      }
    }
    for (const key of EDITABLE) {
      if (!(key in body)) continue;
      const value = String(body[key] ?? '').trim();
      if (MERCHANT_SETTINGS[key].secret && !value) continue;
      await setMerchantSetting(merchantId, key, value);
    }
    await logActivity({ action: 'merchant.integrations_saved', actor: session.uid, merchantId });
    return ok();
  },
  { merchant: true }
);
