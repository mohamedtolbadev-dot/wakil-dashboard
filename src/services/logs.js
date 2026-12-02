import { prisma } from '@/lib/prisma';

/** Best-effort activity log: never throws. */
export async function logActivity({ level = 'info', action, actor = 'system', merchantId = null, meta = null }) {
  try {
    await prisma.activityLog.create({
      data: { level, action, actor, merchantId, meta: meta ? JSON.stringify(meta).slice(0, 4000) : null },
    });
  } catch (error) {
    console.error('[log]', error.message);
  }
}
