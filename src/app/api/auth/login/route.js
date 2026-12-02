import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { writeSession } from '@/lib/auth';
import { fail, ok } from '@/lib/http';

export async function POST(request) {
  const { email, password } = await request.json().catch(() => ({}));
  if (!email || !password) return fail('أدخل البريد الإلكتروني وكلمة المرور');

  const user = await prisma.user.findUnique({
    where: { email: String(email).trim().toLowerCase() },
    include: { merchant: true },
  });
  const valid = user && (await bcrypt.compare(String(password), user.passwordHash));
  if (!valid) return fail('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401);

  if (user.merchant?.status === 'SUSPENDED') return fail('هذا الحساب موقوف، تواصل مع الدعم', 403);

  await writeSession({ uid: user.id, role: user.role, merchantId: user.merchantId });
  return ok({ redirect: user.role === 'ADMIN' ? '/admin' : '/dashboard' });
}
