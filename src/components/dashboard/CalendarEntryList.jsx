import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';

const TYPE_LABEL = { event: 'Event', tema: 'Tema', broadcast: 'Broadcast', program: 'Program' };
const TYPE_TONE = {
  event: 'bg-emerald-100 text-emerald-700',
  tema: 'bg-amber-100 text-amber-700',
  broadcast: 'bg-violet-100 text-violet-700',
  program: 'bg-teal-100 text-teal-700',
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
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${TYPE_TONE[e.type] || 'bg-slate-100 text-slate-600'}`}
                >
                  {TYPE_LABEL[e.type] || 'Manual'}
                </span>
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