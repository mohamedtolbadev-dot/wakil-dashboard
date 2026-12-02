'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatTime, formatPrice } from '@/lib/format';
import { MESSAGE_ROLE_LABEL } from '@/lib/constants';
import { ModeBadge, StatusBadge } from './ui';

const BUBBLE = {
  CUSTOMER: 'me-auto bg-white border border-ink-line',
  AI: 'ms-auto bg-brand-50 border border-brand-100',
  MERCHANT: 'ms-auto bg-ink text-white',
  SYSTEM: 'mx-auto bg-slate-100 text-ink-soft text-xs',
};

export default function ConversationView({ initial }) {
  const [data, setData] = useState(initial);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  // Live refresh (skips while an action is running)
  useEffect(() => {
    const timer = setInterval(async () => {
      if (busy) return;
      try {
        const response = await fetch(`/api/conversations/${initial.id}`, { cache: 'no-store' });
        if (response.ok) setData((await response.json()).conversation);
      } catch {
        /* ignore */
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [initial.id, busy]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [data.messages.length]);

  async function act(action, body) {
    setBusy(true);
    setError(null);
    try {
      const result = await api(`/api/conversations/${data.id}`, 'POST', { action, body });
      setData(result.conversation);
      if (action === 'send') setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const { order, mode } = data;
  const closed = mode === 'CLOSED';

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 lg:flex-row">
      {/* Chat */}
      <section className="panel flex min-h-[70vh] min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink-line px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/conversations" className="text-sm text-ink-soft md:hidden">
              رجوع
            </Link>
            <div>
              <p className="font-bold">{order.customerName}</p>
              <p className="text-xs text-ink-soft" dir="ltr">{data.customerPhone}</p>
            </div>
          </div>
          <ModeBadge mode={mode} />
        </header>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-paper p-4" style={{ maxHeight: '60vh' }}>
          {data.messages.map((message) => (
            <div key={message.id} className={`w-fit max-w-[85%] rounded-lg px-3 py-2 ${BUBBLE[message.role]}`}>
              <p className={`mb-0.5 text-[11px] font-semibold ${message.role === 'MERCHANT' ? 'text-white/70' : 'text-ink-soft'}`}>
                {MESSAGE_ROLE_LABEL[message.role]}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-6">{message.body}</p>
              <p className={`mt-1 text-[11px] ${message.role === 'MERCHANT' ? 'text-white/60' : 'text-ink-soft'}`} suppressHydrationWarning>
                {formatTime(message.createdAt)}
              </p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Takeover bar: changes with the conversation mode */}
        {closed ? (
          <div className="border-t border-ink-line bg-slate-50 px-4 py-3 text-sm text-ink-soft">المحادثة منتهية.</div>
        ) : mode === 'PAUSED' ? (
          <div className="border-t border-amber-200 bg-amber-50 p-3">
            <p className="mb-2 text-xs font-semibold text-amber-800">Wakil موقوف. أنت اللي كتجاوب دابا.</p>
            <div className="flex gap-2">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={2}
                placeholder="اكتب رسالتك للزبون..."
                className="input resize-none"
              />
              <div className="flex flex-col gap-2">
                <button onClick={() => act('send', text)} disabled={busy || !text.trim()} className="btn btn-primary btn-sm">
                  إرسال
                </button>
                <button onClick={() => act('resume')} disabled={busy} className="btn btn-outline btn-sm">
                  رجّع Wakil
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 ${
              mode === 'NEEDS_HUMAN' ? 'border-violet-200 bg-violet-50' : 'border-brand-100 bg-brand-50'
            }`}
          >
            <p className="text-sm font-semibold">
              {mode === 'NEEDS_HUMAN' ? 'Wakil محتاج مساعدتك فهاد المحادثة.' : 'Wakil كيجاوب الزبون دابا.'}
            </p>
            <div className="flex gap-2">
              <button onClick={() => act('pause')} disabled={busy} className="btn btn-primary btn-sm">
                {mode === 'NEEDS_HUMAN' ? 'تدخل وجاوب' : 'وقف Wakil'}
              </button>
              {mode === 'NEEDS_HUMAN' && (
                <button onClick={() => act('resume')} disabled={busy} className="btn btn-outline btn-sm">
                  رجّع Wakil
                </button>
              )}
            </div>
          </div>
        )}
        {error && <p className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">{error}</p>}
      </section>

      {/* Order panel */}
      <aside className="panel w-full shrink-0 p-4 lg:w-64">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">الطلبية</h2>
          <StatusBadge status={order.status} />
        </div>
        <dl className="space-y-2 text-sm">
          <Row label="المنتج" value={order.product} />
          <Row label="الثمن" value={formatPrice(order.price)} />
          <Row label="المدينة" value={order.city || '—'} />
          <Row label="العنوان" value={order.address || '—'} />
          <Row label="محاولات التأكيد" value={order.attempts} />
        </dl>
        {!closed && (
          <div className="mt-4 flex gap-2 border-t border-ink-line pt-4">
            <button onClick={() => act('confirm')} disabled={busy} className="btn btn-primary btn-sm flex-1">
              أكد الطلبية
            </button>
            <button onClick={() => act('cancel')} disabled={busy} className="btn btn-outline btn-sm flex-1">
              ألغِ
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
