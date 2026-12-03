import { prisma } from '@/lib/prisma';
import { DEFAULT_REMINDER_TEXT } from '@/lib/defaults';
import { sendWhatsApp } from './twilio';
import { writeRowStatusIfMatch } from './sheets';
import { logActivity } from './logs';

export function renderTemplate(template, order) {
  return template
    .replaceAll('{name}', order.customerName)
    .replaceAll('{product}', order.product)
    .replaceAll('{price}', order.price ?? '')
    .replaceAll('{city}', order.city || '');
}

export const reminderText = (order) => renderTemplate(DEFAULT_REMINDER_TEXT, order);

/** Variables for the approved WhatsApp template: {{1}} name, {{2}} product, {{3}} price, {{4}} city. */
const templateVariables = (order) => ({
  1: order.customerName,
  2: order.product,
  3: String(order.price ?? ''),
  4: order.city || '',
});

/** Mirrors the order status into the merchant's Google Sheet (best effort). */
export async function pushStatusToSheet(order) {
  try {
    const merchant = await prisma.merchant.findUnique({ where: { id: order.merchantId } });
    if (!merchant?.sheetId || !order.sheetRow) return;
    await writeRowStatusIfMatch(
      merchant.sheetId,
      merchant.sheetTab,
      order.sheetRow,
      order.externalId,
      order.status.toLowerCase(),
      order.merchantId
    );
  } catch (error) {
    await logActivity({
      level: 'warn',
      action: 'sheet.push_failed',
      merchantId: order.merchantId,
      meta: { orderId: order.id, error: error.message },
    });
  }
}

/** Sends a WhatsApp message to the customer and stores it in the conversation. */
export async function sendAndStore({ conversation, order, body, role, useTemplate = false }) {
  const sid = await sendWhatsApp(conversation.customerPhone, body, {
    template: useTemplate ? templateVariables(order) : undefined,
    merchantId: order.merchantId,
  });
  const now = new Date();
  await prisma.$transaction([
    prisma.message.create({ data: { conversationId: conversation.id, role, body, twilioSid: sid } }),
    prisma.conversation.update({ where: { id: conversation.id }, data: { lastMessageAt: now } }),
    prisma.order.update({ where: { id: order.id }, data: { lastContactAt: now } }),
  ]);
}

/** Final decision on an order (confirmed / canceled): closes the conversation. */
export async function finalizeOrder(order, status, actor = 'ai') {
  const updated = await prisma.order.update({ where: { id: order.id }, data: { status } });
  await prisma.conversation.updateMany({ where: { orderId: order.id }, data: { mode: 'CLOSED' } });
  await pushStatusToSheet(updated);
  await logActivity({
    action: `order.${status.toLowerCase()}`,
    actor,
    merchantId: order.merchantId,
    meta: { orderId: order.id },
  });
  return updated;
}

/** Wakil stops answering and flags the conversation for the merchant. */
export async function handoffToHuman(order, reason) {
  const updated = await prisma.order.update({ where: { id: order.id }, data: { status: 'NEEDS_HUMAN' } });
  await prisma.conversation.updateMany({ where: { orderId: order.id }, data: { mode: 'NEEDS_HUMAN' } });
  await pushStatusToSheet(updated);
  await logActivity({
    level: 'warn',
    action: 'order.needs_human',
    merchantId: order.merchantId,
    meta: { orderId: order.id, reason },
  });
  return updated;
}
