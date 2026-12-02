import { prisma } from '@/lib/prisma';
import { httpError } from '@/lib/http';
import { finalizeOrder, pushStatusToSheet, sendAndStore } from './orders';
import { logActivity } from './logs';

/** Conversation list for the merchant inbox (plain, serializable objects). */
export async function listConversations(merchantId) {
  const rows = await prisma.conversation.findMany({
    where: { merchantId },
    orderBy: { lastMessageAt: 'desc' },
    take: 100,
    include: {
      order: { select: { customerName: true, status: true, product: true } },
      messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { body: true, role: true } },
    },
  });
  return rows.map((c) => ({
    id: c.id,
    customerName: c.order.customerName,
    customerPhone: c.customerPhone,
    product: c.order.product,
    orderStatus: c.order.status,
    mode: c.mode,
    lastMessage: c.messages[0]?.body || '',
    lastMessageAt: c.lastMessageAt.toISOString(),
  }));
}

export async function getConversationDetail(merchantId, id) {
  const c = await prisma.conversation.findFirst({
    where: { id, merchantId },
    include: {
      order: true,
      messages: { orderBy: { createdAt: 'asc' }, take: 300 },
    },
  });
  if (!c) return null;
  return {
    id: c.id,
    mode: c.mode,
    customerPhone: c.customerPhone,
    order: {
      id: c.order.id,
      customerName: c.order.customerName,
      product: c.order.product,
      price: c.order.price,
      city: c.order.city,
      address: c.order.address,
      status: c.order.status,
      attempts: c.order.attempts,
    },
    messages: c.messages.map((m) => ({ id: m.id, role: m.role, body: m.body, createdAt: m.createdAt.toISOString() })),
  };
}

/** Merchant actions: pause / resume / send / confirm / cancel. */
export async function applyAction(merchantId, id, { action, body }, actor = 'merchant') {
  const conversation = await prisma.conversation.findFirst({ where: { id, merchantId }, include: { order: true } });
  if (!conversation) throw httpError(404, 'المحادثة غير موجودة');

  const { order } = conversation;
  const setMode = (mode) => prisma.conversation.update({ where: { id }, data: { mode } });

  switch (action) {
    case 'pause':
      if (conversation.mode === 'CLOSED') throw httpError(400, 'المحادثة منتهية');
      await setMode('PAUSED');
      break;

    case 'resume':
      if (['NEW', 'PENDING', 'NEEDS_HUMAN'].includes(order.status)) {
        await setMode('AUTO');
        if (order.status === 'NEEDS_HUMAN') {
          const updated = await prisma.order.update({ where: { id: order.id }, data: { status: 'PENDING' } });
          await pushStatusToSheet(updated);
        }
      } else {
        await setMode('CLOSED');
      }
      break;

    case 'send': {
      const text = String(body || '').trim();
      if (!text) throw httpError(400, 'الرسالة فارغة');
      if (conversation.mode === 'CLOSED') throw httpError(400, 'المحادثة منتهية');
      if (conversation.mode !== 'PAUSED') await setMode('PAUSED');
      await sendAndStore({ conversation, order, body: text, role: 'MERCHANT' });
      break;
    }

    case 'confirm':
      await finalizeOrder(order, 'CONFIRMED', actor);
      break;

    case 'cancel':
      await finalizeOrder(order, 'CANCELED', actor);
      break;

    default:
      throw httpError(400, 'إجراء غير معروف');
  }

  await logActivity({ action: `conversation.${action}`, actor, merchantId, meta: { conversationId: id } });
  return getConversationDetail(merchantId, id);
}
