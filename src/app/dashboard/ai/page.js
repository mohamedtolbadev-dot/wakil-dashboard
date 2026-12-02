import { requireMerchant } from '@/lib/auth';
import { getSetting } from '@/lib/settings';
import AiPromptForm from '@/components/AiPromptForm';
import { PageHeader } from '@/components/ui';

export const metadata = { title: 'الذكاء الاصطناعي — وكيل' };

export default async function DashboardAiPage() {
  await requireMerchant();
  const [prompt, maxUnclear] = await Promise.all([getSetting('ai.systemPrompt'), getSetting('ai.maxUnclear')]);

  return (
    <>
      <PageHeader title="الذكاء الاصطناعي" subtitle="تحكم فطريقة كلام Wakil مع الزبناء" />
      <AiPromptForm initialPrompt={prompt} initialMaxUnclear={maxUnclear} apiPath="/api/dashboard/ai" />
    </>
  );
}
