import OpenAI from 'openai';
import { getSetting } from '@/lib/settings';

const INTENTS = ['confirm', 'cancel', 'change_address', 'question', 'unclear', 'human'];

export async function getOpenAI() {
  const apiKey = await getSetting('openai.apiKey');
  if (!apiKey) throw new Error('OpenAI API key غير مضبوط');
  return new OpenAI({ apiKey });
}

/**
 * Runs the confirmation agent on the conversation so far.
 * Returns { reply, intent, address, city }.
 */
export async function runConfirmationAgent({ order, merchant, history }) {
  const [client, model, prompt, maxUnclear] = await Promise.all([
    getOpenAI(),
    getSetting('openai.model'),
    getSetting('ai.systemPrompt'),
    getSetting('ai.maxUnclear'),
  ]);

  const context = [
    `المتجر: ${merchant.name}`,
    `الزبون: ${order.customerName}`,
    `المنتج: ${order.product}`,
    order.offer && `العرض: ${order.offer}`,
    order.price != null && `الثمن: ${order.price} درهم`,
    `المدينة: ${order.city || 'غير محددة'}`,
    `العنوان: ${order.address || 'غير محدد'}`,
    merchant.offer && `معلومات إضافية من التاجر: ${merchant.offer}`,
    `العدد المسموح لعدم الفهم قبل التحويل لشخص: ${maxUnclear}`,
  ]
    .filter(Boolean)
    .join('\n');

  const system = `${prompt}\n\nسياق الطلبية:\n${context}\n\nأجب فقط بـ JSON بهذا الشكل:\n{"reply": string, "intent": "confirm|cancel|change_address|question|unclear|human", "address": string|null, "city": string|null}`;

  const messages = [
    { role: 'system', content: system },
    ...history.map((m) => ({ role: m.role === 'CUSTOMER' ? 'user' : 'assistant', content: m.body })),
  ];

  const completion = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.3,
    response_format: { type: 'json_object' },
  });

  let parsed;
  try {
    parsed = JSON.parse(completion.choices[0].message.content);
  } catch {
    throw new Error('رد الذكاء الاصطناعي غير صالح');
  }

  return {
    reply: String(parsed.reply || '').trim(),
    intent: INTENTS.includes(parsed.intent) ? parsed.intent : 'unclear',
    address: parsed.address || null,
    city: parsed.city || null,
  };
}
