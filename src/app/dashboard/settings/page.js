import { requireMerchant } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getServiceAccountEmail } from '@/services/sheets';
import { getMerchantSettingsView } from '@/lib/settings';
import MerchantSettingsForm from '@/components/MerchantSettingsForm';
import { PageHeader } from '@/components/ui';

export const metadata = { title: 'الإعدادات — وكيل' };

export default async function SettingsPage() {
  const { session, merchant } = await requireMerchant();
  if (session.role === 'USER') redirect('/dashboard');
  const serviceEmail = await getServiceAccountEmail(merchant.id);
  const integrationView = await getMerchantSettingsView(merchant.id);

  const initial = {
    sheetUrl: merchant.sheetId || '',
    sheetTab: merchant.sheetTab,
    offer: merchant.offer || '',
    confirmTemplate: merchant.confirmTemplate,
    maxAttempts: merchant.maxAttempts,
    retryIntervalMin: merchant.retryIntervalMin,
    wakilEnabled: merchant.wakilEnabled,
    integrations: integrationView,
  };

  return (
    <>
      <PageHeader title="الإعدادات" />
      <MerchantSettingsForm initial={initial} serviceEmail={serviceEmail} />
    </>
  );
}
