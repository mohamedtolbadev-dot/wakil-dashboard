import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/http';
import { processQueue, syncMerchantOrders } from '@/services/confirmation';
import { logActivity } from '@/services/logs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Periodic job (call every 1-2 minutes with: Authorization: Bearer $CRON_SECRET)
 *  1. imports new orders from every merchant's Google Sheet
 *  2. sends first messages / reminders / hand-offs
 */
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return fail('Unauthorized', 401);

  const merchants = await prisma.merchant.findMany({
    where: { status: 'ACTIVE', wakilEnabled: true, sheetId: { not: null } },
  });

  let created = 0;
  for (const merchant of merchants) {
    try {
      created += (await syncMerchantOrders(merchant)).created;
    } catch (error) {
      await logActivity({ level: 'error', action: 'sheet.sync_failed', merchantId: merchant.id, meta: { error: error.message } });
    }
  }

  const queue = await processQueue();
  return ok({ merchants: merchants.length, created, ...queue });
}
