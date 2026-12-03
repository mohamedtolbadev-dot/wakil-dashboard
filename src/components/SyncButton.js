'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function SyncButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  async function sync() {
    setLoading(true);
    setMessage(null);
    try {
      const { result } = await api('/api/sync', 'POST');
      const failures = result.errors ? ` · فشل إرسال ${result.errors}` : '';
      setMessage({ ok: true, text: `طلبيات جديدة: ${result.created} · رسائل مرسلة: ${result.started + result.reminded}${failures}` });
      router.refresh();
    } catch (error) {
      setMessage({ ok: false, text: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button onClick={sync} disabled={loading} className="btn btn-outline">
        {loading ? 'جاري المزامنة...' : 'مزامنة الشيت الآن'}
      </button>
      {message && <p className={`text-xs ${message.ok ? 'text-brand-700' : 'text-rose-600'}`}>{message.text}</p>}
    </div>
  );
}
