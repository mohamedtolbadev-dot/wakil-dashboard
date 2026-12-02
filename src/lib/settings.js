import { prisma } from './prisma';
import { encrypt, decrypt } from './crypto';
import { DEFAULT_SYSTEM_PROMPT } from './defaults';

/**
 * Global settings registry. Value resolution: database (admin UI) -> environment variable -> default.
 * Secrets are stored encrypted and never sent back to the browser.
 */
export const SETTINGS = {
  'twilio.accountSid': { env: 'TWILIO_ACCOUNT_SID' },
  'twilio.authToken': { env: 'TWILIO_AUTH_TOKEN', secret: true },
  'twilio.whatsappFrom': { env: 'TWILIO_WHATSAPP_FROM' },
  'twilio.contentSid': { env: 'TWILIO_CONTENT_SID' },
  'openai.apiKey': { env: 'OPENAI_API_KEY', secret: true },
  'openai.model': { env: 'OPENAI_MODEL', default: 'gpt-4o-mini' },
  'google.serviceAccount': { env: 'GOOGLE_SERVICE_ACCOUNT_JSON', secret: true },
  'ai.systemPrompt': { default: DEFAULT_SYSTEM_PROMPT },
  'ai.maxUnclear': { default: '2' },
};

export async function getSetting(key) {
  const def = SETTINGS[key];
  if (!def) throw new Error(`Unknown setting: ${key}`);

  const row = await prisma.setting.findUnique({ where: { key } });
  if (row && row.value !== '') {
    try {
      return row.secret ? decrypt(row.value) : row.value;
    } catch {
      // Unreadable (ENCRYPTION_KEY changed): fall through to env/default
    }
  }
  return (def.env && process.env[def.env]) || def.default || '';
}

export async function setSetting(key, value) {
  const def = SETTINGS[key];
  if (!def) throw new Error(`Unknown setting: ${key}`);

  const stored = def.secret && value ? encrypt(value) : value;
  await prisma.setting.upsert({
    where: { key },
    update: { value: stored, secret: Boolean(def.secret) },
    create: { key, value: stored, secret: Boolean(def.secret) },
  });
}

/** Safe view for the UI: plain values for normal settings, only `configured` for secrets. */
export async function getSettingsView() {
  const view = {};
  for (const [key, def] of Object.entries(SETTINGS)) {
    const value = await getSetting(key);
    view[key] = def.secret ? { secret: true, configured: Boolean(value) } : { value };
  }
  return view;
}
