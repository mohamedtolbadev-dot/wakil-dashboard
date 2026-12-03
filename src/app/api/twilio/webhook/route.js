import { resolveMerchantIdFromWhatsAppNumber, validateTwilioRequest } from '@/services/twilio';
import { handleCustomerMessage } from '@/services/confirmation';
import { logActivity } from '@/services/logs';

export const dynamic = 'force-dynamic';

const EMPTY_TWIML = '<Response/>';
const xml = (status) => new Response(EMPTY_TWIML, { status, headers: { 'Content-Type': 'text/xml' } });

/** Twilio calls this URL for every incoming WhatsApp message. */
export async function POST(request) {
  const form = await request.formData();
  const params = Object.fromEntries([...form.entries()].map(([key, value]) => [key, String(value)]));

  const valid = await validateTwilioRequest(request.headers.get('x-twilio-signature'), params);
  if (!valid) return new Response('Forbidden', { status: 403 });
  const merchantId = await resolveMerchantIdFromWhatsAppNumber(params.To);

  try {
    await handleCustomerMessage({
      from: params.From,
      body: (params.Body || '').trim(),
      sid: params.MessageSid,
      hasMedia: Number(params.NumMedia || 0) > 0,
      merchantId,
    });
  } catch (error) {
    console.error('[webhook]', error);
    await logActivity({ level: 'error', action: 'webhook.failed', meta: { error: error.message } });
  }

  return xml(200);
}
