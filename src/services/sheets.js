import { JWT } from 'google-auth-library';
import { getSetting } from '@/lib/settings';

/** Expected column order in the merchant's sheet (row 1 = headers). */
export const SHEET_COLUMNS = [
  'order_id', 'date', 'name', 'phone', 'city', 'address', 'product', 'offer', 'price', 'status', 'updated_at',
];
const STATUS_COL = 'J';
const UPDATED_COL = 'K';

export function parseSheetId(urlOrId) {
  if (!urlOrId) return null;
  const match = String(urlOrId).match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  return /^[a-zA-Z0-9_-]{20,}$/.test(urlOrId.trim()) ? urlOrId.trim() : null;
}

async function loadServiceAccount() {
  const raw = await getSetting('google.serviceAccount');
  if (!raw) throw new Error('Google Service Account غير مضبوط');
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Google Service Account JSON غير صالح');
  }
}

export async function getServiceAccountEmail() {
  try {
    return (await loadServiceAccount()).client_email || '';
  } catch {
    return '';
  }
}

export async function getAccessToken() {
  const account = await loadServiceAccount();
  const client = new JWT({
    email: account.client_email,
    key: account.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const { token } = await client.getAccessToken();
  if (!token) throw new Error('تعذر الحصول على token من Google');
  return token;
}

async function sheetsRequest(sheetId, path, init = {}) {
  const token = await getAccessToken();
  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const hint = response.status === 403 || response.status === 404 ? ' (تأكد أن الشيت مشارك مع إيميل الـ Service Account)' : '';
    throw new Error(`Google Sheets: ${data.error?.message || response.statusText}${hint}`);
  }
  return data;
}

const range = (tab, a1) => encodeURIComponent(`${tab}!${a1}`);

/** Reads all data rows as objects keyed by SHEET_COLUMNS, plus `rowNumber`. */
export async function readRows(sheetId, tab) {
  const data = await sheetsRequest(sheetId, `/values/${range(tab, 'A2:K')}`);
  return (data.values || []).map((cells, index) => {
    const row = { rowNumber: index + 2 };
    SHEET_COLUMNS.forEach((column, i) => {
      row[column] = String(cells[i] ?? '').trim();
    });
    return row;
  });
}

/** Writes status + updated_at on a row. */
export async function writeRowStatus(sheetId, tab, rowNumber, status) {
  await sheetsRequest(
    sheetId,
    `/values/${range(tab, `${STATUS_COL}${rowNumber}:${UPDATED_COL}${rowNumber}`)}?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ values: [[status, new Date().toISOString()]] }) }
  );
}

/** Same as writeRowStatus but first checks that the row still holds the expected order_id. */
export async function writeRowStatusIfMatch(sheetId, tab, rowNumber, externalId, status) {
  const data = await sheetsRequest(sheetId, `/values/${range(tab, `A${rowNumber}`)}`);
  const current = String(data.values?.[0]?.[0] ?? '').trim();
  if (current && current !== externalId) return false;
  await writeRowStatus(sheetId, tab, rowNumber, status);
  return true;
}

/** Checks access and header row. Returns { ok, missing }. */
export async function testSheet(sheetId, tab) {
  const data = await sheetsRequest(sheetId, `/values/${range(tab, 'A1:K1')}`);
  const headers = (data.values?.[0] || []).map((h) => String(h).trim().toLowerCase());
  const missing = SHEET_COLUMNS.filter((column, i) => headers[i] !== column);
  return { ok: missing.length === 0, missing };
}
