import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';

const TYPE_LABEL = { event: 'Event', canvassing: 'Canvassing', kol: 'KOL', visit_donatur: 'Visit Donatur', visit_corporate: 'Visit Corporate', corporate: 'Corporate', crm: 'CRM', ads: 'Ads', tema: 'Tema', broadcast: 'Broadcast', program: 'Program' };
const TYPE_TONE = {
  event: 'bg-emerald-500',
  broadcast: 'bg-cyan-500',
  canvassing: 'bg-blue-500',
  kol: 'bg-amber-500',
  visit_donatur: 'bg-violet-500',
  visit_corporate: 'bg-rose-500',
  corporate: 'bg-blue-500',
  crm: 'bg-violet-500',
  ads: 'bg-rose-500',
  tema: 'bg-amber-500',
  broadcast: 'bg-violet-500',
  program: 'bg-teal-500',
};

export default function CalendarEntryList({ entries, isAdmin, onDelete, heading = 'Input Manual Bulan Ini' }) {
  if (!entries || entries.length === 0) return null;

  return (
    <div className="mt-4 border-t border-slate-100 pt-3">
      <p className="mb-2 text-xs font-medium text-slate-500">{heading}</p>
      <ul className="space-y-1.5">
        {entries.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0">
              <span className="flex items-center gap-1.5">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${TYPE_TONE[e.type] || 'bg-slate-400'}`}
                  title={TYPE_LABEL[e.type] || 'Manual'}
                  aria-label={TYPE_LABEL[e.type] || 'Manual'}
                />
                <span className="truncate text-slate-700">{e.title}</span>
              </span>
              <span className="block text-[11px] text-slate-400">
                {e.end_date && e.end_date !== e.date
                  ? `${formatDate(e.date)} – ${formatDate(e.end_date)}`
                  : formatDate(e.date)}
                {e.notes ? ` — ${e.notes}` : ''}
              </span>
            </span>
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-slate-400 hover:text-red-600"
                onClick={() => onDelete(e)}
                title="Hapus"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}