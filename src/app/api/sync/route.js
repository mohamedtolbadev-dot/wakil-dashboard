import { prisma } from '@/lib/prisma';
import { httpError, ok, route } from '@/lib/http';
import { runMerchantCycle } from '@/services/confirmation';

export const dynamic = 'force-dynamic';

export const POST = route(
  async ({ merchantId }) => {
    const merchant = await prisma.merchant.findUnique({ where: { id: merchantId } });
    if (!merchant?.sheetId) throw httpError(400, 'اربط Google Sheet من صفحة الإعدادات أولا');
    return ok({ result: await runMerchantCycle(merchant) });
  },
  { role: ['MERCHANT', 'USER'] }
);
