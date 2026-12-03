import { prisma } from '@/lib/prisma';
import { normalizePhone } from '@/lib/phone';
import { readRows, writeRowStatus } from './sheets';
import { runConfirmationAgent } from './openai';
import { finalizeOrder, handoffToHuman, pushStatusToSheet, renderTemplate, reminderText, sendAndStore } from './orders';
import { logActivity } from './logs';

// ---------------------------------------------------------------------------
// 1) Sheet -> database
// ---------------------------------------------------------------------------

/** Imports new rows (empty status or "new") from the merchant's sheet. */
export async function syncMerchantOrders(merchant) {
  if (!merchant.sheetId) return { created: 0, skipped: 0 };

  const rows = await readRows(merchant.sheetId, merchant.sheetTab, merchant.id);
  const NEW_STATUSES = ['', 'new', 'جديد', 'nouveau', 'جديدة'];
  const fresh = rows.filter((row) => NEW_STATUSES.includes((row.status || '').toLowerCase().trim()));
  const blacklist = new Set((await prisma.blacklist.findMany({ select: { phone: true } })).map((b) => b.phone));

  let created = 0;
  let skipped = 0;

  for (const row of fresh) {
    if (!row.name && !row.phone && !row.order_id) continue; // empty row

    const externalId = row.order_id || `${row.phone}-${(row.date || row.rowNumber).toString().replace(/\s+/g, '_')}`;
    const phone = normalizePhone(row.phone);

    if (!phone || !row.name || !row.product) {
      if (row._statusColIndex >= 0) {
        try {
          await writeRowStatus(merchant.sheetId, merchant.sheetTab, row.rowNumber, 'invalid', row._statusColIndex, row._updatedColIndex, merchant.id);
        } catch (error) {
          await logActivity({ level: 'warn', action: 'sheet.status_update_failed', merchantId: merchant.id, meta: { row: row.rowNumber, error: error.message } });
        }
      }
      skipped++;
      continue;
    }

    const blocked = blacklist.has(phone);
    const price = Number.parseInt(String(row.price || '').replace(/[^0-9]/g, ''), 10);

    let order;
    try {
      order = await prisma.order.create({
        data: {
          merchantId: merchant.id,
          externalId,
          sheetRow: row.rowNumber,
          customerName: row.name,
          phone,
          city: row.city,
          address: row.address,
          product: row.product,
          offer: row.offer || null,
          price: Number.isNaN(price) ? null : price,
          status: blocked ? 'CANCELED' : 'NEW',
          ...(blocked
            ? {}
            : { conversation: { create: { merchantId: merchant.id, customerPhone: phone } } }),
        },
      });
      created++;
    } catch (error) {
      if (error.code === 'P2002') {
        skipped++; // already imported (concurrent run)
        continue;
      }
      throw error;
    }

    if (row._statusColIndex >= 0) {
      try {
        await writeRowStatus(
          merchant.sheetId,
          merchant.sheetTab,
          row.rowNumber,
          blocked ? 'blacklisted' : 'new',
          row._statusColIndex,
          row._updatedColIndex,
          merchant.id
        );
      } catch (error) {
        await logActivity({ level: 'warn', action: 'sheet.status_update_failed', merchantId: merchant.id, meta: { orderId: order.id, row: row.rowNumber, error: error.message } });
      }
    }
  }

  if (created || skipped) {
    await logActivity({ action: 'sheet.sync', merchantId: merchant.id, meta: { created, skipped } });
  }
  return { created, skipped };
}

// ---------------------------------------------------------------------------
// 2) Outbound: first message + reminders
// ---------------------------------------------------------------------------

export async function startConfirmation(orderId) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { merchant: true, conversation: true },
  });
  if (!order?.conversation) return;

  const body = renderTemplate(order.merchant.confirmTemplate, order);
  await sendAndStore({ conversation: order.conversation, order, body, role: 'AI', useTemplate: true });

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { status: 'PENDING', attempts: { increment: 1 } },
  });
  await pushStatusToSheet(updated);
}

/** Sends first messages for NEW orders, reminders for silent ones, and hands off after max attempts. */
export async function processQueue(merchantId) {
  const merchants = await prisma.merchant.findMany({
    where: { status: 'ACTIVE', wakilEnabled: true, ...(merchantId ? { id: merchantId } : {}) },
  });
  const result = { started: 0, reminded: 0, handedOff: 0, errors: 0 };

  for (const merchant of merchants) {
    const base = { merchantId: merchant.id, conversation: { is: { mode: 'AUTO' } } };

    const fresh = await prisma.order.findMany({ where: { ...base, status: 'NEW' }, take: 50 });
    for (const order of fresh) {
      try {
        await startConfirmation(order.id);
        result.started++;
      } catch (error) {
        result.errors++;
        await logActivity({ level: 'error', action: 'confirm.start_failed', merchantId: merchant.id, meta: { orderId: order.id, error: error.message } });
      }
    }

    const threshold = new Date(Date.now() - merchant.retryIntervalMin * 60 * 1000);
    const silent = await prisma.order.findMany({
      where: { ...base, status: 'PENDING', lastContactAt: { lte: threshold } },
      include: { conversation: true },
      take: 50,
    });

    for (const order of silent) {
      try {
        if (order.attempts >= merchant.maxAttempts) {
          await handoffToHuman(order, 'no_reply');
          result.handedOff++;
        } else {
          await sendAndStore({ conversation: order.conversation, order, body: reminderText(order), role: 'AI', useTemplate: true });
          await prisma.order.update({ where: { id: order.id }, data: { attempts: { increment: 1 } } });
          result.reminded++;
        }
      } catch (error) {
        result.errors++;
        await logActivity({ level: 'error', action: 'confirm.reminder_failed', merchantId: merchant.id, meta: { orderId: order.id, error: error.message } });
      }
    }
  }
  return result;
}

/** One full cycle for a single merchant (used by the "sync now" button). */
export async function runMerchantCycle(merchant) {
  const sync = await syncMerchantOrders(merchant);
  const queue = await processQueue(merchant.id);
  return { ...sync, ...queue };
}

// ---------------------------------------------------------------------------
// 3) Inbound: customer message -> AI reply
// ---------------------------------------------------------------------------

async function findConversationByPhone(phone, merchantId) {
  const include = { order: true, merchant: true };
  const merchantFilter = merchantId ? { merchantId } : {};
  const open = await prisma.conversation.findFirst({
    where: { customerPhone: phone, mode: { not: 'CLOSED' }, ...merchantFilter },
    orderBy: { lastMessageAt: 'desc' },
    include,
  });
  return (
    open ||
    prisma.conversation.findFirst({ where: { customerPhone: phone, ...merchantFilter }, orderBy: { lastMessageAt: 'desc' }, include })
  );
}

export async function handleCustomerMessage({ from, body, sid, hasMedia = false, merchantId = null }) {
  const phone = normalizePhone(from);
  if (!phone) return { ignored: true };

  if (sid && (await prisma.message.findUnique({ where: { twilioSid: sid } }))) return { duplicate: true };

  const conversation = await findConversationByPhone(phone, merchantId);
  if (!conversation) {
    await logActivity({ level: 'warn', action: 'webhook.unknown_sender', meta: { phone } });
    return { ignored: true };
  }

  const { order, merchant } = conversation;
  const text = body || (hasMedia ? '[مرفق: صورة / رسالة صوتية]' : '');

  await prisma.message.create({ data: { conversationId: conversation.id, role: 'CUSTOMER', body: text, twilioSid: sid || null } });
  await prisma.conversation.update({ where: { id: conversation.id }, data: { lastMessageAt: new Date() } });

  // The customer wrote again after the conversation ended: let the merchant decide.
  if (conversation.mode === 'CLOSED') {
    await prisma.conversation.update({ where: { id: conversation.id }, data: { mode: 'NEEDS_HUMAN' } });
    return { reopened: true };
  }

  if (conversation.mode !== 'AUTO' || !merchant.wakilEnabled || merchant.status !== 'ACTIVE') return { handedOff: true };

  if (hasMedia) {
    await handoffToHuman(order, 'media_message');
    return { handedOff: true };
  }

  try {
    const history = await prisma.message.findMany({
      where: { conversationId: conversation.id, role: { in: ['CUSTOMER', 'AI', 'MERCHANT'] } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const result = await runConfirmationAgent({ order, merchant, history: history.reverse() });

    if (result.reply) {
      await sendAndStore({ conversation, order, body: result.reply, role: 'AI' });
    }

    switch (result.intent) {
      case 'confirm':
        await finalizeOrder(order, 'CONFIRMED', 'ai');
        break;
      case 'cancel':
        await finalizeOrder(order, 'CANCELED', 'ai');
        break;
      case 'change_address': {
        const data = {};
        if (result.address) data.address = result.address;
        if (result.city) data.city = result.city;
        if (Object.keys(data).length) {
          await prisma.order.update({ where: { id: order.id }, data });
          await logActivity({ action: 'order.address_changed', merchantId: merchant.id, meta: { orderId: order.id, previous: { address: order.address, city: order.city }, next: data } });
        }
        break;
      }
      case 'human':
        await handoffToHuman(order, 'ai_requested');
        break;
      default:
        break;
    }
    return { intent: result.intent };
  } catch (error) {
    await logActivity({ level: 'error', action: 'ai.failed', merchantId: merchant.id, meta: { orderId: order.id, error: error.message } });
    await handoffToHuman(order, 'ai_error');
    return { error: error.message };
  }
}
