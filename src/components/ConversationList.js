'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ModeBadge } from './ui';
import { formatTime } from '@/lib/format';

const FILTERS = [
  ['all', 'الكل'],
  ['NEEDS_HUMAN', 'يحتاج تدخل'],
  ['PAUSED', 'موقوف'],
  ['AUTO', 'نشط'],
];

export default function ConversationList({ initial }) {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState('all');
  const pathname = usePathname();
  const activeId = pathname.split('/')[3]; // /dashboard/conversations/[id]

  // Live refresh
  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        const response = await fetch('/api/conversations', { cache: 'no-store' });
        if (response.ok && !stopped) setItems((await response.json()).items);
      } catch {
        /* keep the last known list */
      }
    }
    const timer = setInterval(load, 5000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  const shown = items.filter((item) => filter === 'all' || item.mode === filter);

  return (
    <div className={`panel flex-col overflow-hidden md:flex md:w-80 md:shrink-0 ${activeId ? 'hidden' : 'flex'}`}>
      <div className="flex gap-1 overflow-x-auto border-b border-ink-line p-2">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold ${
              filter === value ? 'bg-ink text-white' : 'text-ink-soft hover:bg-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="max-h-[70vh] flex-1 overflow-y-auto">
        {shown.length === 0 && <li className="px-4 py-10 text-center text-sm text-ink-soft">لا توجد محادثات هنا.</li>}
        {shown.map((item) => (
          <li key={item.id}>
            <Link
              href={`/dashboard/conversations/${item.id}`}
              className={`block border-b border-ink-line px-4 py-3 hover:bg-slate-50 ${
                item.id === activeId ? 'bg-brand-50' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-bold">{item.customerName}</span>
                <span className="shrink-0 text-xs text-ink-soft" suppressHydrationWarning>
                  {formatTime(item.lastMessageAt)}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-ink-soft">{item.lastMessage || item.product}</p>
              <div className="mt-2">
                <ModeBadge mode={item.mode} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
