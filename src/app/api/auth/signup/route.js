import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { writeSession } from '@/lib/auth';
import { fail, ok } from '@/lib/http';
import { DEFAULT_CONFIRM_TEMPLATE } from '@/lib/defaults';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim();
  const password = String(body.password || '');

  if (name.length < 2) return fail('اسم المتجر مطلوب');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('البريد الإلكتروني غير صالح');
  if (password.length < 8) return fail('كلمة المرور خاصها تكون 8 أحرف على الأقل');

  if (await prisma.user.findUnique({ where: { email } })) {
    return fail('هاد البريد الإلكتروني موجود من قبل', 409);
  }

  const merchant = await prisma.merchant.create({
    data: {
      name,
      phone: phone || null,
      confirmTemplate: DEFAULT_CONFIRM_TEMPLATE,
      users: {
        create: {
          email,
          name,
          role: 'MERCHANT',
          passwordHash: await bcrypt.hash(password, 10),
        },
      },
    },
  });

  const user = await prisma.user.findUnique({ where: { email } });
  await writeSession({ uid: user.id, role: 'MERCHANT', merchantId: merchant.id });
  return ok({ redirect: '/dashboard/settings' });
}
