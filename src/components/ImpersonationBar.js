'use client';

import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function ImpersonationBar({ merchantName }) {
  const router = useRouter();

  async function exit() {
    await api('/api/admin/impersonate', 'DELETE');
    router.push('/admin/clients');
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-100 px-4 py-2 text-sm text-amber-900">
      <span>
        أنت تشاهد حساب التاجر: <strong>{merchantName}</strong>
      </span>
      <button onClick={exit} className="btn btn-sm btn-outline">
        الرجوع للوحة الأدمين
      </button>
    </div>
  );
}
