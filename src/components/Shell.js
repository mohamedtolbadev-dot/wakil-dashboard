import { MessageCircle } from 'lucide-react';
import NavLinks from './NavLinks';
import LogoutButton from './LogoutButton';

function Brand({ subtitle }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
        <MessageCircle size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-bold leading-tight">وكيل</span>
        <span className="block truncate text-xs text-ink-soft">{subtitle}</span>
      </span>
    </div>
  );
}

/** App frame: white sidebar on desktop (right, RTL), top bar + bottom tab bar on mobile. */
export default function Shell({ subtitle, links, badges, userLabel, banner, children }) {
  return (
    <div className="min-h-screen md:flex">
      <header className="flex items-center justify-between border-b border-ink-line bg-white px-4 py-3 md:hidden">
        <Brand subtitle={subtitle} />
        <LogoutButton iconOnly />
      </header>

      <aside className="md:fixed md:inset-y-0 md:right-0 md:flex md:w-60 md:flex-col md:border-l md:border-ink-line md:bg-white">
        <div className="hidden px-5 py-6 md:block">
          <Brand subtitle={subtitle} />
        </div>
        <NavLinks links={links} badges={badges} />
        <div className="mt-auto hidden border-t border-ink-line px-5 py-4 md:block">
          <p className="truncate text-sm font-semibold">{userLabel}</p>
          <LogoutButton />
        </div>
      </aside>

      <div className="min-w-0 flex-1 md:mr-60">
        {banner}
        <main className="mx-auto max-w-6xl p-4 pb-24 md:p-8">{children}</main>
      </div>
    </div>
  );
}
