'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Notice } from './ui';

const EMPTY = { name: '', email: '', password: '', phone: '' };

export default function CreateClientForm() {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api('/api/admin/clients', 'POST', form);
      setForm(EMPTY);
      setNotice({ tone: 'brand', text: 'تمت إضافة الكليان' });
      router.refresh();
    } catch (error) {
      setNotice({ tone: 'rose', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel mb-6 p-5">
      <h2 className="mb-4 text-lg font-bold">إضافة كليان</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label">اسم المتجر</label>
          <input className="input" value={form.name} onChange={set('name')} required />
        </div>
        <div>
          <label className="label">رقم الهاتف (اختياري)</label>
          <input className="input" dir="ltr" value={form.phone} onChange={set('phone')} />
        </div>
        <div>
          <label className="label">البريد الإلكتروني</label>
          <input type="email" className="input" dir="ltr" value={form.email} onChange={set('email')} required />
        </div>
        <div>
          <label className="label">كلمة المرور</label>
          <input type="password" className="input" dir="ltr" minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} required />
        </div>
      </div>
      {notice && <div className="mt-4"><Notice tone={notice.tone}>{notice.text}</Notice></div>}
      <button type="submit" disabled={busy} className="btn btn-primary mt-4">إضافة</button>
    </form>
  );
}
