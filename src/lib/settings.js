import { prisma } from './prisma';
import { encrypt, decrypt } from './crypto';
import { DEFAULT_SYSTEM_PROMPT } from './defaults';

export const MERCHANT_SETTINGS = {
  'twilio.accountSid': {},
  'twilio.authToken': { secret: true },
  'twilio.whatsappFrom': {},
  'twilio.contentSid': {},
  'openai.apiKey': { secret: true },
  'openai.model': { default: 'gpt-4o-mini' },
  'google.serviceAccount': { secret: true },
  'ai.systemPrompt': { default: DEFAULT_SYSTEM_PROMPT },
  'ai.maxUnclear': { default: '2' },
};

/** Get a per-merchant setting. */
export async function getMerchantSetting(merchantId, key) {
  const def = MERCHANT_SETTINGS[key];
  if (!def) throw new Error(`Unknown merchant setting: ${key}`);
  const row = await prisma.merchantSetting.findUnique({ where: { merchantId_key: { merchantId, key } } });
  if (row && row.value !== '') {
    try { return row.secret ? decrypt(row.value) : row.value; } catch {}
  }
  return def.default || '';
}

export async function setMerchantSetting(merchantId, key, value) {
  const def = MERCHANT_SETTINGS[key];
  if (!def) throw new Error(`Unknown merchant setting: ${key}`);
  const stored = def.secret && value ? encrypt(value) : value;
  await prisma.merchantSetting.upsert({
    where: { merchantId_key: { merchantId, key } },
    update: { value: stored, secret: Boolean(def.secret) },
    create: { merchantId, key, value: stored, secret: Boolean(def.secret) },
  });
}

/** Safe view for merchant settings UI. */
export async function getMerchantSettingsView(merchantId) {
  const view = {};
  for (const [key, def] of Object.entries(MERCHANT_SETTINGS)) {
    const value = await getMerchantSetting(merchantId, key);
    view[key] = def.secret ? { secret: true, configured: Boolean(value) } : { value };
  }
  return view;
}
