import { requireMerchant } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getServiceAccountEmail } from '@/services/sheets';
import MerchantSettingsForm from '@/components/MerchantSettingsForm';
import { PageHeader } from '@/components/ui';

export const metadata = { title: 'الإعدادات — وكيل' };

export default async function SettingsPage() {
  const { session, merchant } = await requireMerchant();
  if (session.role === 'USER') redirect('/dashboard');
  const serviceEmail = await getServiceAccountEmail();

  const initial = {
    sheetUrl: merchant.sheetId ? `https://docs.google.com/spreadsheets/d/${merchant.sheetId}` : '',
    sheetTab: merchant.sheetTab,
    offer: merchant.offer || '',
    confirmTemplate: merchant.confirmTemplate,
    maxAttempts: merchant.maxAttempts,
    retryIntervalMin: merchant.retryIntervalMin,
    wakilEnabled: merchant.wakilEnabled,
  };

  return (
    <>
      <PageHeader title="الإعدادات" />
      <MerchantSettingsForm initial={initial} serviceEmail={serviceEmail} />
    </>
  );
}
