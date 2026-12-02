import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from './prisma';
import { COOKIE_NAME, SESSION_MAX_AGE, signSession, verifySession } from './session-token';

/** Session payload: { uid, role, merchantId, viewAs? } */
export async function readSession() {
  const token = cookies().get(COOKIE_NAME)?.value;
  return token ? verifySession(token) : null;
}

export async function writeSession({ uid, role, merchantId, viewAs }) {
  const token = await signSession({ uid, role, merchantId: merchantId || null, viewAs: viewAs || null });
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSession() {
  cookies().delete(COOKIE_NAME);
}

/** For pages: redirect to /login when there is no (valid) session or the role does not match. */
export async function requireSession(role) {
  const session = await readSession();
  if (!session) redirect('/login');
  if (role) {
    const allowed = Array.isArray(role) ? role : [role];
    if (!allowed.includes(session.role)) {
      if (session.role === 'ADMIN') redirect('/admin');
      else redirect('/dashboard');
    }
  }
  return session;
}

/** For merchant pages: resolves the merchant (own account, or the one an admin is viewing as). */
export async function requireMerchant() {
  const session = await readSession();
  if (!session) redirect('/login');

  const allowed = ['ADMIN', 'MERCHANT', 'USER'];
  if (!allowed.includes(session.role)) redirect('/login');

  const merchantId = session.viewAs || session.merchantId;
  if (!merchantId) {
    if (session.role === 'ADMIN') redirect('/admin');
    else redirect('/login');
  }

  const merchant = await prisma.merchant.findUnique({ where: { id: merchantId } });
  if (!merchant) redirect('/login');

  const impersonating = Boolean(session.viewAs);
  if (merchant.status === 'SUSPENDED' && !impersonating) redirect('/login?suspended=1');

  return { session, merchant, impersonating };
}
