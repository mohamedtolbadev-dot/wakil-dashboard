// Full class strings so Tailwind can detect them.
export const TONES = {
  slate: 'bg-slate-100 text-slate-700',
  amber: 'bg-amber-100 text-amber-800',
  brand: 'bg-brand-50 text-brand-700',
  rose: 'bg-rose-100 text-rose-700',
  violet: 'bg-violet-100 text-violet-700',
};

export const ORDER_STATUS = {
  NEW: { label: 'جديد', tone: 'slate' },
  PENDING: { label: 'بانتظار الرد', tone: 'amber' },
  CONFIRMED: { label: 'مؤكد', tone: 'brand' },
  CANCELED: { label: 'ملغي', tone: 'rose' },
  NEEDS_HUMAN: { label: 'يحتاج تدخل', tone: 'violet' },
};

export const CONVERSATION_MODE = {
  AUTO: { label: 'Wakil يجاوب', tone: 'brand' },
  PAUSED: { label: 'موقوف', tone: 'amber' },
  NEEDS_HUMAN: { label: 'يحتاج تدخل', tone: 'violet' },
  CLOSED: { label: 'منتهية', tone: 'slate' },
};

export const MESSAGE_ROLE_LABEL = { CUSTOMER: 'الزبون', AI: 'Wakil', MERCHANT: 'التاجر', SYSTEM: 'النظام' };
