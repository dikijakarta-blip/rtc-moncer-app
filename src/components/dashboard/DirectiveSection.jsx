import { Megaphone, ListChecks } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { formatDate } from '@/lib/format';

const ICONS = { arahan: Megaphone, follow_up: ListChecks };
const EMPTY_TEXT = {
  arahan: 'Belum ada arahan pengurus.',
  follow_up: 'Belum ada item follow up.',
};

export default function DirectiveSection({ kind, title, items, readOnly = false }) {
  const Icon = ICONS[kind] || Megaphone;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3 mb-4 rounded-lg bg-emerald-50/80 p-3">
        <div className="rounded-lg bg-white p-2 shadow-sm"><Icon className="h-4 w-4 shrink-0 text-emerald-800" /></div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-emerald-950 truncate">{title}</h3>
          <p className="text-xs text-slate-500">{items.length} catatan</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-400 py-4 text-center">{EMPTY_TEXT[kind]}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-emerald-200">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800">{item.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {item.date ? formatDate(item.date) : ''}
                    {item.pic ? `${item.date ? ' · ' : ''}PIC: ${item.pic}` : ''}
                  </p>
                </div>

              </div>
              {item.detail && <p className="text-sm text-slate-600 mt-1.5 whitespace-pre-line">{item.detail}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {kind === 'follow_up' && <StatusBadge status={item.status} />}
                {item.due_date && <span className="text-[11px] text-slate-500">Tenggat: {formatDate(item.due_date)}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}