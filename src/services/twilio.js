import twilio from 'twilio';
import { getSetting } from '@/lib/settings';

export async function getTwilioClient() {
  const [sid, token] = await Promise.all([getSetting('twilio.accountSid'), getSetting('twilio.authToken')]);
  if (!sid || !token) throw new Error('Twilio غير مضبوط (Account SID / Auth Token)');
  return twilio(sid, token);
}

const asWhatsApp = (value) => (value.startsWith('whatsapp:') ? value : `whatsapp:${value}`);

/**
 * Sends a WhatsApp message. With `template` + a configured Content SID, sends the approved template
 * (required to open a conversation outside the 24h window); otherwise sends free text.
 */
export async function sendWhatsApp(to, body, { template } = {}) {
  const [client, from, contentSid] = await Promise.all([
    getTwilioClient(),
    getSetting('twilio.whatsappFrom'),
    getSetting('twilio.contentSid'),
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

/** Verifies the X-Twilio-Signature header of an incoming webhook. */
export async function validateTwilioRequest(signature, params) {
  if (process.env.TWILIO_SKIP_VALIDATION === 'true') return true;
  const token = await getSetting('twilio.authToken');
  const appUrl = process.env.APP_URL;
  if (!token || !appUrl || !signature) return false;
  return twilio.validateRequest(token, signature, `${appUrl.replace(/\/$/, '')}/api/twilio/webhook`, params);
}
