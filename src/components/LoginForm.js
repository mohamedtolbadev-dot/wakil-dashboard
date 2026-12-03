'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Notice } from './ui';

export default function LoginForm({ suspended }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(suspended ? 'هذا الحساب موقوف، تواصل مع الدعم' : null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { redirect } = await api('/api/auth/login', 'POST', { email, password });
      router.push(redirect);
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label">البريد الإلكتروني</label>
        <input type="email" className="input" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div>
        <label className="label">كلمة المرور</label>
        <input type="password" className="input" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      {error && <Notice tone="rose">{error}</Notice>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? 'جاري الدخول...' : 'دخول'}
      </button>
      <p className="text-center text-sm text-ink-soft">
        ما عندكش حساب؟{' '}
        <Link href="/signup" className="font-bold text-brand hover:underline">أنشئ حساب تاجر</Link>
      </p>
    </form>
  );
}
