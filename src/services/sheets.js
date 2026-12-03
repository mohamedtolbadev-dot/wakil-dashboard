import { JWT } from 'google-auth-library';
import { getMerchantSetting } from '@/lib/settings';

/** Expected column order in the merchant's sheet (row 1 = headers). */
export const SHEET_COLUMNS = [
  'order_id', 'date', 'name', 'phone', 'city', 'address', 'product', 'offer', 'price', 'status', 'updated_at',
];

/** Maps alternative header names to internal field names. */
const COLUMN_ALIASES = {
  nom: 'name', prénom: 'name', prenom: 'name',
  téléphone: 'phone', telephone: 'phone', tel: 'phone', 'n° tel': 'phone',
  ville: 'city',
  adresse: 'address',
  produit: 'product',
  taille: 'offer', couleur: 'offer', 'taille/couleur': 'offer',
  prix: 'price', 'prix (dh)': 'price',
  statut: 'status', état: 'status', etat: 'status',
  date: 'date',
};

function normalizeHeader(h) {
  const key = String(h).trim().toLowerCase();
  return COLUMN_ALIASES[key] || key;
}

export function parseSheetId(urlOrId) {
  if (!urlOrId) return null;
  const match = String(urlOrId).match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  return /^[a-zA-Z0-9_-]{20,}$/.test(urlOrId.trim()) ? urlOrId.trim() : null;
}

async function loadServiceAccount(merchantId) {
  if (!merchantId) throw new Error('Google Service Account غير مربوط بتاجر');
  const raw = await getMerchantSetting(merchantId, 'google.serviceAccount');
  if (!raw) throw new Error('Google Service Account غير مضبوط');
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Google Service Account JSON غير صالح');
  }
}

export async function getServiceAccountEmail(merchantId) {
  try {
    return (await loadServiceAccount(merchantId)).client_email || '';
  } catch {
    return '';
  }
}

export async function getAccessToken(merchantId) {
  const account = await loadServiceAccount(merchantId);
  const client = new JWT({
    email: account.client_email,
    key: account.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const { token } = await client.getAccessToken();
  if (!token) throw new Error('تعذر الحصول على token من Google');
  return token;
}

async function sheetsRequest(merchantId, sheetId, path, init = {}) {
  const token = await getAccessToken(merchantId);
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
export async function readRows(sheetId, tab, merchantId) {
  const data = await sheetsRequest(merchantId, sheetId, `/values/${range(tab, 'A1:Z')}`);
  const [headerRow, ...dataRows] = data.values || [];
  if (!headerRow) return [];

  const headers = headerRow.map(normalizeHeader);
  const statusColIndex = headers.indexOf('status');
  const updatedColIndex = headers.indexOf('updated_at');

  return dataRows.map((cells, index) => {
    const row = { rowNumber: index + 2, _statusColIndex: statusColIndex, _updatedColIndex: updatedColIndex };
    headers.forEach((col, i) => {
      if (!col || col === 'updated_at') return;
      // إلا عندنا taille و couleur نجمعهم فـ offer
      if (col === 'offer' && row.offer) {
        row.offer = `${row.offer} - ${String(cells[i] ?? '').trim()}`;
      } else {
        row[col] = String(cells[i] ?? '').trim();
      }
    });
    return row;
  });
}

function colLetter(index) {
  let value = index + 1;
  let result = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

/** Writes status + updated_at on a row. */
export async function writeRowStatus(sheetId, tab, rowNumber, status, statusColIndex = 9, updatedColIndex = null, merchantId) {
  if (statusColIndex < 0) return false;
  const sc = colLetter(statusColIndex);
  await sheetsRequest(
    merchantId,
    sheetId,
    `/values/${range(tab, `${sc}${rowNumber}`)}?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ values: [[status]] }) }
  );
  if (updatedColIndex !== null && updatedColIndex >= 0) {
    const updatedCol = colLetter(updatedColIndex);
    await sheetsRequest(
      merchantId,
      sheetId,
      `/values/${range(tab, `${updatedCol}${rowNumber}`)}?valueInputOption=RAW`,
      { method: 'PUT', body: JSON.stringify({ values: [[new Date().toISOString()]] }) }
    );
  }
  return true;
}

/** Same as writeRowStatus but first checks that the row still holds the expected order_id. */
export async function writeRowStatusIfMatch(sheetId, tab, rowNumber, externalId, status, merchantId) {
  const data = await sheetsRequest(merchantId, sheetId, `/values/${range(tab, 'A1:Z1')}`);
  const headers = (data.values?.[0] || []).map(normalizeHeader);
  const statusColIndex = headers.indexOf('status');
  if (statusColIndex < 0) return false;

  const orderIdColIndex = headers.indexOf('order_id');
  if (orderIdColIndex >= 0) {
    const orderIdCol = colLetter(orderIdColIndex);
    const rowData = await sheetsRequest(merchantId, sheetId, `/values/${range(tab, `${orderIdCol}${rowNumber}`)}`);
    const current = String(rowData.values?.[0]?.[0] ?? '').trim();
    if (current && current !== externalId) return false;
  }

  const updatedColIndex = headers.indexOf('updated_at');
  return writeRowStatus(sheetId, tab, rowNumber, status, statusColIndex, updatedColIndex, merchantId);
}

/** Checks access and header row. Returns { ok, missing, headers }. */
export async function testSheet(sheetId, tab, merchantId) {
  const data = await sheetsRequest(merchantId, sheetId, `/values/${range(tab, 'A1:Z1')}`);
  const headers = (data.values?.[0] || []).map(normalizeHeader);
  const required = ['name', 'phone', 'product'];
  const missingRequired = required.filter((col) => !headers.includes(col));
  const missingOptional = SHEET_COLUMNS.filter((col) => !required.includes(col) && !headers.includes(col));
  return { ok: missingRequired.length === 0, missingRequired, missingOptional, headers };
}
