/** Normalizes Moroccan / international numbers to E.164 (+2126XXXXXXXX). Returns null if invalid. */
export function normalizePhone(raw) {
  if (!raw) return null;
  let value = String(raw).trim().replace(/[\s().-]/g, '');
  if (value.startsWith('whatsapp:')) value = value.slice(9);

  if (value.startsWith('+')) value = value.slice(1);
  else if (value.startsWith('00')) value = value.slice(2);
  else if (/^0[5-7]\d{8}$/.test(value)) value = `212${value.slice(1)}`;
  else if (/^[5-7]\d{8}$/.test(value)) value = `212${value}`;

  return /^\d{9,15}$/.test(value) ? `+${value}` : null;
}
