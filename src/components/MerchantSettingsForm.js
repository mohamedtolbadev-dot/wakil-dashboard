'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Notice } from './ui';

export default function MerchantSettingsForm({ initial, serviceEmail }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const set = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }));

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
      router.refresh();
      return { tone: 'brand', text: 'تم حفظ الإعدادات' };
    });

  const testSheet = () =>
    run(async () => {
      const result = await api('/api/settings/merchant', 'POST');
      return { tone: result.warning ? 'amber' : 'brand', text: result.message };
    });

  return (
    <div className="space-y-6">
      <section className="panel p-5">
        <h2 className="mb-1 text-lg font-bold">ربط Google Sheet</h2>
        <p className="mb-4 text-sm text-ink-soft">الصفحة كتكتب الطلبيات فهاد الشيت، و Wakil كيقراها منه.</p>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="label">رابط الشيت</label>
            <input className="input" dir="ltr" value={form.sheetUrl} onChange={set('sheetUrl')} placeholder="https://docs.google.com/spreadsheets/d/..." />
          </div>
          <div>
            <label className="label">اسم الـ tab</label>
            <input className="input" dir="ltr" value={form.sheetTab} onChange={set('sheetTab')} />
          </div>
        </div>

        <div className="mt-4 space-y-2 text-sm text-ink-soft">
          <p>
            1. شارك الشيت (صلاحية Editor) مع:{' '}
            <span className="font-semibold text-ink" dir="ltr">{serviceEmail || 'لم يتم ضبط Service Account بعد (الأدمين)'}</span>
          </p>
          <p>2. السطر الأول خاصو يحتوي الأعمدة بهاد الترتيب:</p>
          <p className="rounded-md bg-slate-50 px-3 py-2 text-xs" dir="ltr">
            order_id | date | name | phone | city | address | product | offer | price | status | updated_at
          </p>
        </div>

        <div className="mt-4">
          <button onClick={testSheet} disabled={busy} className="btn btn-outline btn-sm">اختبار الاتصال</button>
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
