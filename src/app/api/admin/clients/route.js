import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { DEFAULT_CONFIRM_TEMPLATE } from '@/lib/defaults';
import { httpError, ok, route } from '@/lib/http';
import { logActivity } from '@/services/logs';

/** Create a merchant account + its first user. */
export const POST = route(
  async ({ request, session }) => {
    const body = await request.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || !email) throw httpError(400, 'الاسم والبريد الإلكتروني مطلوبان');
    if (password.length < 8) throw httpError(400, 'كلمة المرور 8 أحرف على الأقل');
    if (await prisma.user.findUnique({ where: { email } })) throw httpError(409, 'هذا البريد مستعمل من قبل');

    const merchant = await prisma.merchant.create({
      data: {
        name,
        phone: String(body.phone || '').trim() || null,
        confirmTemplate: DEFAULT_CONFIRM_TEMPLATE,
        users: { create: { email, name, role: 'MERCHANT', passwordHash: await bcrypt.hash(password, 10) } },
      },
    });

    await logActivity({ action: 'admin.client_created', actor: session.uid, merchantId: merchant.id });
    return ok({ id: merchant.id }, 201);
  },
  { role: 'ADMIN' }
);
