import twilio from 'twilio';
import { getMerchantSetting } from '@/lib/settings';
import { prisma } from '@/lib/prisma';

async function getTwilioSetting(merchantId, key) {
  if (!merchantId) throw new Error('الحساب غير مربوط بتاجر');
  return getMerchantSetting(merchantId, key);
}

export async function getTwilioClient(merchantId) {
  const [sid, token] = await Promise.all([getTwilioSetting(merchantId, 'twilio.accountSid'), getTwilioSetting(merchantId, 'twilio.authToken')]);
  if (!sid || !token) throw new Error('Twilio غير مضبوط (Account SID / Auth Token)');
  return twilio(sid, token);
}

const asWhatsApp = (value) => (value.startsWith('whatsapp:') ? value : `whatsapp:${value}`);

export async function sendWhatsApp(to, body, { template, merchantId } = {}) {
  const [client, from, contentSid] = await Promise.all([
    getTwilioClient(merchantId),
    getTwilioSetting(merchantId, 'twilio.whatsappFrom'),
    getTwilioSetting(merchantId, 'twilio.contentSid'),
  ]);
  if (!from) throw new Error('رقم WhatsApp المرسل غير مضبوط');

  const params = { from: asWhatsApp(from), to: asWhatsApp(to) };
  if (template && contentSid) {
    params.contentSid = contentSid;
    params.contentVariables = JSON.stringify(template);
  } else {
    params.body = body;
  }

  const message = await client.messages.create(params);
  return message.sid;
}

export async function resolveMerchantIdFromWhatsAppNumber(to) {
  const normalized = String(to || '').trim();
  if (!normalized) return null;
  const withoutPrefix = normalized.replace(/^whatsapp:/, '');
  const settings = await prisma.merchantSetting.findMany({
    where: { key: 'twilio.whatsappFrom', value: { in: [normalized, withoutPrefix, `whatsapp:${withoutPrefix}`] } },
    select: { merchantId: true },
  });
  return settings.length === 1 ? settings[0].merchantId : null;
}

export async function validateTwilioRequest(signature, params) {
  if (process.env.TWILIO_SKIP_VALIDATION === 'true') return true;
  const to = String(params.To || '').trim();
  const settings = await prisma.merchantSetting.findMany({
    where: { key: 'twilio.whatsappFrom', value: { in: [to, to.replace(/^whatsapp:/, '')] } },
    select: { merchantId: true },
  });
  if (settings.length !== 1) return false;
  const token = await getMerchantSetting(settings[0].merchantId, 'twilio.authToken');
  const appUrl = process.env.APP_URL;
  if (!token || !appUrl || !signature) return false;
  return twilio.validateRequest(token, signature, `${appUrl.replace(/\/$/, '')}/api/twilio/webhook`, params);
}
