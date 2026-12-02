import { CONVERSATION_MODE, ORDER_STATUS, TONES } from '@/lib/constants';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

/** A single bordered strip with divided cells (instead of a row of identical cards). */
export function StatStrip({ items }) {
  return (
    <dl className="panel mb-6 grid grid-cols-2 divide-ink-line md:grid-cols-4 md:divide-x md:divide-x-reverse">
      {items.map((item) => (
        <div key={item.label} className="border-b border-ink-line p-4 md:border-b-0">
          <dt className="text-xs font-semibold text-ink-soft">{item.label}</dt>
          <dd className="mt-1 text-2xl font-bold">{item.value}</dd>
          {item.hint && <p className="mt-1 text-xs text-ink-soft">{item.hint}</p>}
        </div>
      ))}
    </dl>
  );
}

export function Badge({ tone = 'slate', children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const meta = ORDER_STATUS[status] || ORDER_STATUS.NEW;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function ModeBadge({ mode }) {
  const meta = CONVERSATION_MODE[mode] || CONVERSATION_MODE.AUTO;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function Notice({ tone = 'slate', children }) {
  const styles = {
    slate: 'border-ink-line bg-slate-50 text-ink-soft',
    brand: 'border-brand-100 bg-brand-50 text-brand-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
    rose: 'border-rose-200 bg-rose-50 text-rose-700',
  };
  return <div className={`rounded-md border px-3 py-2 text-sm ${styles[tone]}`}>{children}</div>;
}

export function Empty({ children }) {
  return <div className="px-4 py-10 text-center text-sm text-ink-soft">{children}</div>;
}
