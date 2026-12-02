'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Notice } from './ui';

export default function ClientControls({ merchant }) {
  const router = useRouter();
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

  const patch = (data) => run(() => api(`/api/admin/clients/${merchant.id}`, 'PATCH', data));
  const viewAs = () =>
    run(async () => {
      await api('/api/admin/impersonate', 'POST', { merchantId: merchant.id });
      router.push('/dashboard/conversations');
    });

  const suspended = merchant.status === 'SUSPENDED';

  return (
    <div className="panel space-y-5 p-5">
      <div className="flex flex-wrap gap-2">
        <button onClick={viewAs} disabled={busy} className="btn btn-primary">دخول بحساب الكليان</button>
        <button onClick={() => patch({ wakilEnabled: !merchant.wakilEnabled })} disabled={busy} className="btn btn-outline">
          {merchant.wakilEnabled ? 'وقف Wakil عند هاد الكليان' : 'تشغيل Wakil'}
        </button>
        <button onClick={() => patch({ status: suspended ? 'ACTIVE' : 'SUSPENDED' })} disabled={busy} className={`btn ${suspended ? 'btn-primary' : 'btn-danger'}`}>
          {suspended ? 'تفعيل الحساب' : 'تعليق الحساب'}
        </button>
      </div>

      <div>
        <label className="label">الخطة</label>
        <select className="input max-w-48" value={merchant.plan} onChange={(e) => patch({ plan: e.target.value })} disabled={busy}>
          <option value="pilot">Pilot</option>
          <option value="starter">Starter</option>
          <option value="pro">Pro</option>
        </select>
      </div>

      {error && <Notice tone="rose">{error}</Notice>}
    </div>
  );
}
