'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Empty, Notice } from './ui';

export default function BlacklistManager({ items }) {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function run(task) {
    setBusy(true);
    setError(null);
    try {
      await task();
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const add = (event) =>
    run(async () => {
      event.preventDefault();
      await api('/api/admin/blacklist', 'POST', { phone, reason });
      setPhone('');
      setReason('');
    });

  const remove = (id) => run(() => api('/api/admin/blacklist', 'DELETE', { id }));

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="panel flex flex-wrap items-end gap-3 p-5">
        <div>
          <label className="label">رقم الهاتف</label>
          <input className="input" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06XXXXXXXX" required />
        </div>
        <div className="min-w-48 flex-1">
          <label className="label">السبب (اختياري)</label>
          <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary">إضافة</button>
      </form>

      {error && <Notice tone="rose">{error}</Notice>}

      <div className="panel overflow-x-auto">
        {items.length === 0 ? (
          <Empty>اللائحة فارغة. الأرقام اللي كتزاد هنا كتتلغى طلبياتها تلقائيا عند الاستيراد.</Empty>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-head">الرقم</th>
                <th className="table-head">السبب</th>
                <th className="table-head">التاريخ</th>
                <th className="table-head" />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="table-cell" dir="ltr">{item.phone}</td>
                  <td className="table-cell">{item.reason || '—'}</td>
                  <td className="table-cell">{formatDateTime(item.createdAt)}</td>
                  <td className="table-cell text-end">
                    <button onClick={() => remove(item.id)} disabled={busy} className="btn btn-outline btn-sm">حذف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
