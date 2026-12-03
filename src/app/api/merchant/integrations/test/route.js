import { getMerchantSetting } from '@/lib/settings';
import { httpError, ok, route } from '@/lib/http';
import twilio from 'twilio';
import OpenAI from 'openai';
import { getAccessToken } from '@/services/sheets';

export const POST = route(
  async ({ request, merchantId }) => {
    const { service } = await request.json().catch(() => ({}));

    if (service === 'twilio') {
      const [sid, token, from] = await Promise.all([
        getMerchantSetting(merchantId, 'twilio.accountSid'),
        getMerchantSetting(merchantId, 'twilio.authToken'),
        getMerchantSetting(merchantId, 'twilio.whatsappFrom'),
      ]);
      if (!sid || !token) throw httpError(400, 'Account SID أو Auth Token ناقص');
      if (!from) throw httpError(400, 'رقم WhatsApp المرسل ناقص');
      const client = twilio(sid, token);
      const account = await client.api.v2010.accounts(sid).fetch();
      return ok({ message: `Twilio متصل (${account.friendlyName})` });
    }

    if (service === 'openai') {
      const apiKey = await getMerchantSetting(merchantId, 'openai.apiKey');
      if (!apiKey) throw httpError(400, 'OpenAI API key ناقص');
      const client = new OpenAI({ apiKey });
      await client.models.list();
      const model = await getMerchantSetting(merchantId, 'openai.model');
      return ok({ message: `OpenAI متصل (${model})` });
    }

    if (service === 'google') {
      await getAccessToken(merchantId);
      return ok({ message: 'Google متصل ✅' });
    }

    throw httpError(400, 'خدمة غير معروفة');
  },
  { merchant: true }
);
