import { requireMerchant } from '@/lib/auth';
import { listConversations } from '@/services/conversations';
import ConversationList from '@/components/ConversationList';
import { PageHeader } from '@/components/ui';

export default async function ConversationsLayout({ children }) {
  const { merchant } = await requireMerchant();
  const items = await listConversations(merchant.id);

  return (
    <>
      <PageHeader title="المحادثات" subtitle="تابع شنو كيدور بين Wakil والزبناء، وتدخل فأي وقت" />
      <div className="flex gap-4">
        <ConversationList initial={items} />
        <div className="flex min-w-0 flex-1">{children}</div>
      </div>
    </>
  );
}
