'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Notice } from './ui';

export default function SignupForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await api('/api/auth/signup', 'POST', form);
      router.push(result.redirect);
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label">اسم المتجر</label>
        <input className="input" value={form.name} onChange={set('name')} autoComplete="organization" required />
      </div>
      <div>
        <label className="label">البريد الإلكتروني</label>
        <input type="email" className="input" dir="ltr" value={form.email} onChange={set('email')} autoComplete="email" required />
      </div>
      <div>
        <label className="label">رقم الهاتف (اختياري)</label>
        <input type="tel" className="input" dir="ltr" value={form.phone} onChange={set('phone')} autoComplete="tel" />
      </div>
      <div>
        <label className="label">كلمة المرور</label>
        <input type="password" className="input" dir="ltr" value={form.password} onChange={set('password')} autoComplete="new-password" minLength={8} required />
      </div>
      {error && <Notice tone="rose">{error}</Notice>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'}
      </button>
    </form>
  );
}
