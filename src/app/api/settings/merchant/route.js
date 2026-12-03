import { prisma } from '@/lib/prisma';
import { httpError, ok, route } from '@/lib/http';
import { parseSheetId, testSheet } from '@/services/sheets';
import { logActivity } from '@/services/logs';

const clamp = (value, min, max, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? fallback : Math.min(max, Math.max(min, n));
};

/** Save merchant settings. */
export const PUT = route(
  async ({ request, merchantId, session }) => {
    const body = await request.json().catch(() => ({}));

    const sheetUrl = String(body.sheetUrl || '').trim();
    const sheetId = sheetUrl ? parseSheetId(sheetUrl) : null;
    if (sheetUrl && !sheetId) throw httpError(400, 'رابط Google Sheet غير صالح');

    const confirmTemplate = String(body.confirmTemplate || '').trim();
    if (!confirmTemplate) throw httpError(400, 'نص رسالة التأكيد مطلوب');

    await prisma.merchant.update({
      where: { id: merchantId },
      data: {
        sheetId,
        sheetTab: String(body.sheetTab || 'Sheet1').trim() || 'Sheet1',
        offer: String(body.offer || '').trim() || null,
        confirmTemplate,
        maxAttempts: clamp(body.maxAttempts, 1, 10, 3),
        retryIntervalMin: clamp(body.retryIntervalMin, 10, 1440, 120),
        wakilEnabled: Boolean(body.wakilEnabled),
      },
    });

    await logActivity({ action: 'merchant.settings_saved', actor: 'merchant', merchantId });
    return ok();
  },
  { merchant: true }
);

/** Test the Google Sheet connection. */
export const POST = route(
  async ({ merchantId }) => {
    const merchant = await prisma.merchant.findUnique({ where: { id: merchantId } });
    if (!merchant?.sheetId) throw httpError(400, 'احفظ رابط Google Sheet أولا');

    const result = await testSheet(merchant.sheetId, merchant.sheetTab, merchantId);
    const requiredMessage = result.ok
      ? 'تم الاتصال بالشيت بنجاح، والأعمدة الأساسية موجودة ✅'
      : `تم الاتصال بالشيت، لكن الأعمدة الأساسية التالية ناقصة: ${result.missingRequired.join(', ')}`;
    const optionalMessage = result.missingOptional.length
      ? ` أعمدة اختيارية غير موجودة: ${result.missingOptional.join(', ')}.`
      : '';
    return ok({
      message: `${requiredMessage}${optionalMessage}`,
      warning: !result.ok,
      missingRequired: result.missingRequired,
      missingOptional: result.missingOptional,
      headers: result.headers,
    });
  },
  { merchant: true }
);
