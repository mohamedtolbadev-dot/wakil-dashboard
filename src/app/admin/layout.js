import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import { requireSession } from '@/lib/auth';

const LINKS = [
  { href: '/admin', label: 'نظرة عامة', icon: 'overview' },
  { href: '/admin/clients', label: 'الكليانات', icon: 'clients' },
  { href: '/admin/integrations', label: 'الربط', icon: 'integrations' },
  { href: '/admin/ai', label: 'الذكاء', icon: 'ai' },
  { href: '/admin/logs', label: 'السجلات', icon: 'logs' },
  { href: '/admin/blacklist', label: 'الحظر', icon: 'blacklist' },
];

export default async function AdminLayout({ children }) {
  const session = await requireSession('ADMIN');
  const user = await prisma.user.findUnique({ where: { id: session.uid }, select: { email: true } });

  return (
    <Shell subtitle="لوحة الأدمين" links={LINKS} userLabel={user?.email || 'Admin'}>
      {children}
    </Shell>
  );
}
