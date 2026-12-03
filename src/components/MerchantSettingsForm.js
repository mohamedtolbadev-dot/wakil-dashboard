'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Notice } from './ui';

export default function MerchantSettingsForm({ initial, serviceEmail }) {
  const router = useRouter();
  const integrationView = initial.integrations || {};
  const [form, setForm] = useState(initial);
  const [integrations, setIntegrations] = useState({
    'twilio.accountSid': integrationView['twilio.accountSid']?.value || '',
    'twilio.authToken': '',
    'twilio.whatsappFrom': integrationView['twilio.whatsappFrom']?.value || '',
    'twilio.contentSid': integrationView['twilio.contentSid']?.value || '',
    'openai.apiKey': '',
    'openai.model': integrationView['openai.model']?.value || 'gpt-4o-mini',
    'google.serviceAccount': '',
  });
  const [prompt, setPrompt] = useState(integrationView['ai.systemPrompt']?.value || '');
  const [maxUnclear, setMaxUnclear] = useState(integrationView['ai.maxUnclear']?.value || '2');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [credentialFileName, setCredentialFileName] = useState('');

  const set = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }));
  const setIntegration = (key) => (event) =>
    setIntegrations((current) => ({ ...current, [key]: event.target.value }));
  const secretPlaceholder = (key) => integrationView[key]?.configured
    ? '•••••••• محفوظ (اتركه فارغا للإبقاء عليه)'
    : 'غير مضبوط';

  async function run(task) {
    setBusy(true);
    setNotice(null);
    try {
      setNotice(await task());
    } catch (error) {
      setNotice({ tone: 'rose', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      await api('/api/settings/merchant', 'PUT', form);
      await api('/api/merchant/integrations', 'PUT', integrations);
      await api('/api/dashboard/ai', 'PUT', { systemPrompt: prompt, maxUnclear });
      setIntegrations((current) => ({ ...current, 'twilio.authToken': '', 'openai.apiKey': '', 'google.serviceAccount': '' }));
      router.refresh();
      return { tone: 'brand', text: 'تم حفظ الإعدادات' };
    });

  const saveIntegrations = async () => {
    await api('/api/merchant/integrations', 'PUT', integrations);
    setIntegrations((current) => ({ ...current, 'twilio.authToken': '', 'openai.apiKey': '', 'google.serviceAccount': '' }));
  };

  const testIntegration = (service) =>
    run(async () => {
      await saveIntegrations();
      const result = await api('/api/merchant/integrations/test', 'POST', { service });
      router.refresh();
      return { tone: 'brand', text: result.message };
    });

  const testSheet = () =>
    run(async () => {
      await saveIntegrations();
      await api('/api/settings/merchant', 'PUT', form);
      const result = await api('/api/settings/merchant', 'POST');
      router.refresh();
      return {
        tone: result.warning ? 'amber' : 'brand',
        text: `${result.message}${result.headers?.length ? ` عناوين الشيت المقروءة: ${result.headers.join('، ')}` : ''}`,
      };
    });

  const loadCredentialFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.client_email || !parsed.private_key) throw new Error('missing_fields');
      setIntegrations((current) => ({ ...current, 'google.serviceAccount': text }));
      setCredentialFileName(file.name);
    } catch {
      setCredentialFileName('');
      setNotice({ tone: 'rose', text: 'ملف Credentials غير صالح، خاصو يكون JSON' });
    }
  };

  return (
    <div className="space-y-6">
      <section className="panel p-5">
        <h2 className="mb-1 text-lg font-bold">ربط Google Sheet</h2>
        <p className="mb-4 text-sm text-ink-soft">الصفحة كتكتب الطلبيات فهاد الشيت، و Wakil كيقراها منه.</p>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="label">Sheet ID</label>
            <input className="input" dir="ltr" value={form.sheetUrl} onChange={set('sheetUrl')} placeholder="1KFb01Bg_CjYLX56M..." />
            <p className="hint">تنقدر تحط Sheet ID وحده أو الرابط الكامل للشيت.</p>
          </div>
          <div>
            <label className="label">Sheet Name (Tab)</label>
            <input className="input" dir="ltr" value={form.sheetTab} onChange={set('sheetTab')} placeholder="Sheet1" />
          </div>
        </div>

        <div className="mt-4 space-y-2 text-sm text-ink-soft">
          <p>
            1. شارك الشيت (صلاحية Editor) مع:{' '}
            <span className="font-semibold text-ink" dir="ltr">{serviceEmail || 'لم يتم ضبط Service Account بعد في صفحة الربط'}</span>
          </p>
          <p>2. ترتيب الأعمدة ما مهمش؛ Wakil كيتعرف عليهم من العناوين. تقدر تستعمل العربية أو الفرنسية، بحال Nom و Téléphone و Ville و Adresse و Produit و Statut.</p>
          <p className="rounded-md bg-slate-50 px-3 py-2 text-xs" dir="ltr">
            order_id | date | name/Nom | phone/Téléphone | city/Ville | address/Adresse | product/Produit | offer/Taille/Couleur | price/Prix | status/Statut | updated_at
          </p>
        </div>

        <div className="mt-4">
          <button onClick={testSheet} disabled={busy} className="btn btn-outline btn-sm">
            {busy ? 'جاري الاختبار...' : 'حفظ واختبار الاتصال'}
          </button>
          <p className="hint">كيحفظ إعدادات Google وبيانات الشيت، ثم كيجرب قراءة صف العناوين من التبويب المحدد.</p>
        </div>
      </section>

      <section className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Twilio (WhatsApp)</h2>
          <button type="button" onClick={() => testIntegration('twilio')} disabled={busy} className="btn btn-outline btn-sm">اختبار</button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Account SID</label>
            <input className="input" dir="ltr" value={integrations['twilio.accountSid']} onChange={setIntegration('twilio.accountSid')} />
          </div>
          <div>
            <label className="label">Auth Token</label>
            <input type="password" className="input" dir="ltr" autoComplete="off" value={integrations['twilio.authToken']} onChange={setIntegration('twilio.authToken')} placeholder={secretPlaceholder('twilio.authToken')} />
          </div>
          <div>
            <label className="label">رقم WhatsApp المرسل</label>
            <input className="input" dir="ltr" value={integrations['twilio.whatsappFrom']} onChange={setIntegration('twilio.whatsappFrom')} placeholder="whatsapp:+212..." />
          </div>
          <div>
            <label className="label">Content SID (اختياري)</label>
            <input className="input" dir="ltr" value={integrations['twilio.contentSid']} onChange={setIntegration('twilio.contentSid')} />
          </div>
        </div>
      </section>

      <section className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">OpenAI</h2>
          <button type="button" onClick={() => testIntegration('openai')} disabled={busy} className="btn btn-outline btn-sm">اختبار</button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">API key</label>
            <input type="password" className="input" dir="ltr" autoComplete="off" value={integrations['openai.apiKey']} onChange={setIntegration('openai.apiKey')} placeholder={secretPlaceholder('openai.apiKey')} />
          </div>
          <div>
            <label className="label">الموديل</label>
            <input className="input" dir="ltr" value={integrations['openai.model']} onChange={setIntegration('openai.model')} />
          </div>
        </div>
      </section>

      <section className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Google Service Account</h2>
          <button type="button" onClick={() => testIntegration('google')} disabled={busy} className="btn btn-outline btn-sm">اختبار</button>
        </div>
        <label className="label">Credentials File (.json)</label>
        <input type="file" accept=".json,application/json" className="input" dir="ltr" onChange={loadCredentialFile} />
        {credentialFileName && <p className="hint">تم تحميل: {credentialFileName}</p>}
        <label className="label mt-4">Service Account JSON</label>
        <textarea className="input font-mono text-xs" dir="ltr" rows={6} value={integrations['google.serviceAccount']} onChange={setIntegration('google.serviceAccount')} placeholder={secretPlaceholder('google.serviceAccount')} />
      </section>

      <section className="panel p-5">
        <h2 className="mb-4 text-lg font-bold">إعدادات الذكاء الاصطناعي</h2>
        <label className="label">System prompt</label>
        <textarea className="input leading-7" rows={12} value={prompt} onChange={(event) => setPrompt(event.target.value)} />
        <div className="mt-4">
          <label className="label">عدد مرات عدم الفهم قبل التحويل للتاجر</label>
          <input type="number" min={1} max={5} className="input max-w-32" value={maxUnclear} onChange={(event) => setMaxUnclear(event.target.value)} />
        </div>
      </section>

      <section className="panel p-5">
        <h2 className="mb-4 text-lg font-bold">رسالة التأكيد</h2>
        <label className="label">نص الرسالة الأولى</label>
        <textarea className="input" rows={5} value={form.confirmTemplate} onChange={set('confirmTemplate')} />
        <p className="hint">المتغيرات المتاحة: {'{name}'} {'{product}'} {'{price}'} {'{city}'}</p>

        <div className="mt-4">
          <label className="label">معلومات إضافية لـ Wakil (اختياري)</label>
          <textarea className="input" rows={3} value={form.offer} onChange={set('offer')} placeholder="مثال: التوصيل مجاني فوق 300 درهم، مدة التوصيل 24-48 ساعة" />
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">عدد المحاولات</label>
            <input type="number" min={1} max={10} className="input" value={form.maxAttempts} onChange={set('maxAttempts')} />
            <p className="hint">بعدها كتتحول الطلبية للتاجر.</p>
          </div>
          <div>
            <label className="label">الفاصل بين المحاولات (دقائق)</label>
            <input type="number" min={10} max={1440} className="input" value={form.retryIntervalMin} onChange={set('retryIntervalMin')} />
          </div>
        </div>
      </section>

      <section className="panel p-5">
        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-4 w-4 accent-brand" checked={form.wakilEnabled} onChange={set('wakilEnabled')} />
          <span>
            <span className="block font-bold">تشغيل Wakil</span>
            <span className="text-sm text-ink-soft">إلا طفيتو، Wakil ما غاديش يصيفط ولا يجاوب حتى لشي زبون.</span>
          </span>
        </label>
      </section>

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <button onClick={save} disabled={busy} className="btn btn-primary">حفظ التغييرات</button>
    </div>
  );
}
