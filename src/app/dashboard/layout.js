import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import { requireMerchant } from '@/lib/auth';

const LINKS = [
  { href: '/dashboard', label: 'نظرة عامة', icon: 'overview' },
  { href: '/dashboard/orders', label: 'الطلبيات', icon: 'orders' },
  { href: '/dashboard/conversations', label: 'المحادثات', icon: 'conversations' },
  { href: '/dashboard/settings', label: 'الإعدادات', icon: 'settings', roles: ['MERCHANT'] },
];

export default async function DashboardLayout({ children }) {
  const { session, merchant } = await requireMerchant();
  const needsHuman = await prisma.conversation.count({ where: { merchantId: merchant.id, mode: 'NEEDS_HUMAN' } });
  const role = session.role;
  const visibleLinks = LINKS.filter((l) => !l.roles || l.roles.includes(role));

  return (
    <Shell
      subtitle={merchant.name}
      links={visibleLinks}
      badges={{ '/dashboard/conversations': needsHuman }}
      userLabel={merchant.name}
    >
      {children}
    </Shell>
  );
}
