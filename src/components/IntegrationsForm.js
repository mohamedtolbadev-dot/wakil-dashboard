'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Notice } from './ui';

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export default function IntegrationsForm({ view, webhookUrl, cronUrl }) {
  const router = useRouter();
  const [form, setForm] = useState({
    'twilio.accountSid': view['twilio.accountSid'].value,
    'twilio.authToken': '',
    'twilio.whatsappFrom': view['twilio.whatsappFrom'].value,
    'twilio.contentSid': view['twilio.contentSid'].value,
    'openai.apiKey': '',
    'openai.model': view['openai.model'].value,
    'google.serviceAccount': '',
  });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const secretPlaceholder = (key) => (view[key].configured ? '•••••••• محفوظ (اتركه فارغا للإبقاء عليه)' : 'غير مضبوط');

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
      await api('/api/admin/integrations', 'PUT', form);
      setForm((current) => ({ ...current, 'twilio.authToken': '', 'openai.apiKey': '', 'google.serviceAccount': '' }));
      router.refresh();
      return { tone: 'brand', text: 'تم حفظ الإعدادات' };
    });

  const test = (service) =>
    run(async () => ({ tone: 'brand', text: (await api('/api/admin/integrations/test', 'POST', { service })).message }));

  return (
    <div className="space-y-6">
      <section className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Twilio (WhatsApp)</h2>
          <button onClick={() => test('twilio')} disabled={busy} className="btn btn-outline btn-sm">اختبار</button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Account SID">
            <input className="input" dir="ltr" value={form['twilio.accountSid']} onChange={set('twilio.accountSid')} />
          </Field>
          <Field label="Auth Token">
            <input className="input" dir="ltr" type="password" autoComplete="off" value={form['twilio.authToken']} onChange={set('twilio.authToken')} placeholder={secretPlaceholder('twilio.authToken')} />
          </Field>
          <Field label="رقم WhatsApp المرسل" hint="مثال: whatsapp:+14155238886">
            <input className="input" dir="ltr" value={form['twilio.whatsappFrom']} onChange={set('twilio.whatsappFrom')} />
          </Field>
          <Field label="Content SID (قالب معتمد، اختياري)" hint="ضروري لفتح محادثة جديدة خارج نافذة 24 ساعة. بلاه كتخدم الرسائل النصية فقط (sandbox).">
            <input className="input" dir="ltr" value={form['twilio.contentSid']} onChange={set('twilio.contentSid')} />
          </Field>
        </div>
        <div className="mt-4 rounded-md bg-slate-50 p-3 text-xs leading-6 text-ink-soft">
          <p>Webhook (When a message comes in) فـ Twilio:</p>
          <p className="font-semibold text-ink" dir="ltr">{webhookUrl}</p>
        </div>
      </section>

      <section className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">OpenAI</h2>
          <button onClick={() => test('openai')} disabled={busy} className="btn btn-outline btn-sm">اختبار</button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="API key">
            <input className="input" dir="ltr" type="password" autoComplete="off" value={form['openai.apiKey']} onChange={set('openai.apiKey')} placeholder={secretPlaceholder('openai.apiKey')} />
          </Field>
          <Field label="الموديل">
            <input className="input" dir="ltr" value={form['openai.model']} onChange={set('openai.model')} />
          </Field>
        </div>
      </section>

      <section className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Google Sheets</h2>
          <button onClick={() => test('google')} disabled={busy} className="btn btn-outline btn-sm">اختبار</button>
        </div>
        <Field label="Service Account JSON" hint="الصق محتوى ملف JSON كامل. كل تاجر خاصو يشارك الشيت ديالو مع client_email.">
          <textarea className="input font-mono text-xs" dir="ltr" rows={6} value={form['google.serviceAccount']} onChange={set('google.serviceAccount')} placeholder={secretPlaceholder('google.serviceAccount')} />
        </Field>
      </section>

      <section className="panel p-5">
        <h2 className="mb-2 text-lg font-bold">المهمة الدورية (Cron)</h2>
        <p className="text-sm text-ink-soft">استدعِ هاد الرابط كل دقيقة أو دقيقتين (GET) مع الـ header: Authorization: Bearer CRON_SECRET</p>
        <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs font-semibold" dir="ltr">{cronUrl}</p>
      </section>

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <button onClick={save} disabled={busy} className="btn btn-primary">حفظ الإعدادات</button>
      <p className="hint">الاختبارات كتستعمل القيم المحفوظة، احفظ قبل ما تختبر.</p>
    </div>
  );
}
