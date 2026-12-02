import { NextResponse } from 'next/server';
import { readSession } from './auth';

export const ok = (data = {}, status = 200) => NextResponse.json({ ok: true, ...data }, { status });
export const fail = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

/**
 * Wraps an API handler with auth + error handling.
 * options.role     -> required role ('ADMIN' | 'MERCHANT')
 * options.merchant -> requires a merchant context (own account or admin "view as")
 * Handler receives: { request, params, session, merchantId }
 */
export function route(handler, { role, merchant } = {}) {
  return async (request, context) => {
    try {
      const session = await readSession();
      if (!session) return fail('يجب تسجيل الدخول', 401);
      if (role) {
    const allowed = Array.isArray(role) ? role : [role];
    if (!allowed.includes(session.role)) return fail('غير مسموح', 403);
  }

      const merchantId = session.viewAs || session.merchantId || null;
      if (merchant && !merchantId) return fail('لا يوجد حساب تاجر مرتبط', 400);

      return await handler({ request, params: context?.params || {}, session, merchantId });
    } catch (error) {
      console.error('[api]', error);
      return fail(error.message || 'خطأ غير متوقع', error.status || 500);
    }
  };
}
