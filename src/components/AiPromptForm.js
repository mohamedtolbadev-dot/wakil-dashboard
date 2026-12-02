'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Notice } from './ui';

export default function AiPromptForm({ initialPrompt, initialMaxUnclear, apiPath = '/api/admin/ai' }) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [maxUnclear, setMaxUnclear] = useState(initialMaxUnclear);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  async function save() {
    setBusy(true);
    setNotice(null);
    try {
      await api(apiPath, 'PUT', { systemPrompt: prompt, maxUnclear });
      setNotice({ tone: 'brand', text: 'تم الحفظ، التغيير كيطبق على المحادثات الجاية' });
    } catch (error) {
      setNotice({ tone: 'rose', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="panel p-5">
        <label className="label">System prompt</label>
        <textarea className="input leading-7" rows={16} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        <p className="hint">كيتزاد ليه تلقائيا سياق الطلبية (المنتج، الثمن، العنوان...) وصيغة الرد JSON. ما خاصكش تكتبهم هنا.</p>
      </div>
      <div className="panel p-5">
        <label className="label">عدد مرات عدم الفهم قبل التحويل للتاجر</label>
        <input type="number" min={1} max={5} className="input max-w-32" value={maxUnclear} onChange={(e) => setMaxUnclear(e.target.value)} />
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <button onClick={save} disabled={busy} className="btn btn-primary">حفظ</button>
    </div>
  );
}
