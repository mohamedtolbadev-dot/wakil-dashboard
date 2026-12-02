'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { api } from '@/lib/api';

export default function LogoutButton({ iconOnly = false }) {
  const router = useRouter();

  async function logout() {
    await api('/api/auth/logout', 'POST').catch(() => {});
    router.push('/login');
    router.refresh();
  }

  return (
    <button
      onClick={logout}
      aria-label="تسجيل الخروج"
      className="mt-1 inline-flex items-center gap-2 text-sm text-ink-soft transition-colors hover:text-ink"
    >
      <LogOut size={18} strokeWidth={1.75} aria-hidden="true" />
      {!iconOnly && 'تسجيل الخروج'}
    </button>
  );
}
