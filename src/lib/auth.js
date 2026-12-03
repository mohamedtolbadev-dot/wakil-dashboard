import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from './prisma';
import { COOKIE_NAME, SESSION_MAX_AGE, signSession, verifySession } from './session-token';

/** Session payload: { uid, role, merchantId } */
export async function readSession() {
  const token = cookies().get(COOKIE_NAME)?.value;
  return token ? verifySession(token) : null;
}

export async function writeSession({ uid, role, merchantId }) {
  const token = await signSession({ uid, role, merchantId: merchantId || null });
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
    redirect('/dashboard');
    }
  }
  return session;
}

/** For merchant pages: resolves the merchant attached to the current account. */
export async function requireMerchant() {
  const session = await readSession();
  if (!session) redirect('/login');

  const allowed = ['MERCHANT', 'USER'];
  if (!allowed.includes(session.role)) redirect('/login');

  const merchantId = session.merchantId;
  if (!merchantId) redirect('/login');

  const merchant = await prisma.merchant.findUnique({ where: { id: merchantId } });
  if (!merchant) redirect('/login');

  if (merchant.status === 'SUSPENDED') redirect('/login?suspended=1');

  return { session, merchant };
}
