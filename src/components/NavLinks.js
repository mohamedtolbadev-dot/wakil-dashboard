'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bot, LayoutDashboard, MessagesSquare, Package, Plug, ScrollText, Settings, ShieldBan, Users } from 'lucide-react';

// Icons are referenced by key because server layouts cannot pass components to client components.
const ICONS = {
  overview: LayoutDashboard,
  orders: Package,
  conversations: MessagesSquare,
  settings: Settings,
  clients: Users,
  integrations: Plug,
  ai: Bot,
  logs: ScrollText,
  blacklist: ShieldBan,
};

const ROOTS = ['/dashboard', '/admin'];

/** Bottom tab bar on mobile, vertical list in the sidebar on desktop. One accent color, solid fills only. */
export default function NavLinks({ links, badges = {} }) {
  const pathname = usePathname();
  const isActive = (href) => (ROOTS.includes(href) ? pathname === href : pathname.startsWith(href));

  return (
    <nav
      aria-label="القائمة الرئيسية"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-ink-line bg-white pb-[env(safe-area-inset-bottom)] md:static md:flex-col md:gap-1 md:border-0 md:px-3 md:pb-0"
    >
      {links.map((link) => {
        const Icon = ICONS[link.icon];
        const active = isActive(link.href);
        const count = badges[link.href];

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors md:flex-none md:flex-row md:gap-3 md:rounded-md md:px-3 md:py-2.5 md:text-sm ${
              active ? 'text-brand md:bg-brand md:text-white' : 'text-ink-soft hover:text-ink md:hover:bg-slate-100'
            }`}
          >
            <span className="relative">
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              {count > 0 && (
                <span className="absolute -end-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white md:hidden">
                  {count}
                </span>
              )}
            </span>
            <span className="truncate">{link.label}</span>
            {count > 0 && (
              <span
                className={`hidden rounded-full px-2 py-0.5 text-xs font-bold md:ms-auto md:inline ${
                  active ? 'bg-white text-brand' : 'bg-brand text-white'
                }`}
              >
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
