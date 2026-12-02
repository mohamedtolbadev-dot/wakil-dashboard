import { getSettingsView } from '@/lib/settings';
import IntegrationsForm from '@/components/IntegrationsForm';
import { PageHeader } from '@/components/ui';

export const metadata = { title: 'الربط — وكيل' };

export default async function IntegrationsPage() {
  const view = await getSettingsView();
  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');

  return (
    <>
      <PageHeader title="الربط (Integrations)" subtitle="المفاتيح كتتخزن مشفرة فالسيرفر ولا كترجع للمتصفح أبدا" />
      <IntegrationsForm view={view} webhookUrl={`${appUrl}/api/twilio/webhook`} cronUrl={`${appUrl}/api/cron/run`} />
    </>
  );
}
