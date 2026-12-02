import { getSetting } from '@/lib/settings';
import { httpError, ok, route } from '@/lib/http';
import { getTwilioClient } from '@/services/twilio';
import { getOpenAI } from '@/services/openai';
import { getAccessToken } from '@/services/sheets';

const tests = {
  async twilio() {
    const [client, sid, from] = await Promise.all([getTwilioClient(), getSetting('twilio.accountSid'), getSetting('twilio.whatsappFrom')]);
    if (!from) throw new Error('رقم WhatsApp المرسل غير مضبوط');
    const account = await client.api.v2010.accounts(sid).fetch();
    return `Twilio متصل (الحساب: ${account.friendlyName}, الحالة: ${account.status})`;
  },
  async openai() {
    const client = await getOpenAI();
    await client.models.list();
    return `OpenAI متصل (الموديل: ${await getSetting('openai.model')})`;
  },
  async google() {
    await getAccessToken();
    return 'Google متصل ✅';
  },
};

/** Body: { service: 'twilio' | 'openai' | 'google' } */
export const POST = route(
  async ({ request }) => {
    const { service } = await request.json().catch(() => ({}));
    if (!tests[service]) throw httpError(400, 'خدمة غير معروفة');
    try {
      return ok({ message: await tests[service]() });
    } catch (error) {
      throw httpError(400, error.message);
    }
  },
  { role: 'ADMIN' }
);
