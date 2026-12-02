import { notFound } from 'next/navigation';
import { requireMerchant } from '@/lib/auth';
import { getConversationDetail } from '@/services/conversations';
import ConversationView from '@/components/ConversationView';

export const metadata = { title: 'محادثة — وكيل' };

export default async function ConversationPage({ params }) {
  const { merchant } = await requireMerchant();
  const conversation = await getConversationDetail(merchant.id, params.id);
  if (!conversation) notFound();

  return <ConversationView key={conversation.id} initial={conversation} />;
}
